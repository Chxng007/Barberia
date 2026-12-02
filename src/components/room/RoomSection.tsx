"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import clsx from "clsx";
import { ArrowLeft, Hand } from "lucide-react";
import { business } from "@/data/business";
import { hotspots } from "@/data/room";
import { chooseRoomMode, isCoarsePointer } from "@/lib/device";
import { useUi } from "@/store/useUi";
import { RoomFallback } from "./RoomFallback";
import { runHotspot } from "./actions";
import { OpenStatus } from "@/components/ui/OpenStatus";

function subscribeMobile(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

const RoomCanvas = dynamic(() => import("./RoomCanvas"), { ssr: false, loading: () => null });

/**
 * Hero a pantalla completa. Primero se pinta el póster (LCP) con hotspots funcionales;
 * el canvas 3D se carga después (escritorio: en reposo; móvil: al primer gesto) y aparece encima.
 */
export function RoomSection() {
  const roomMode = useUi((s) => s.roomMode);
  const setRoomMode = useUi((s) => s.setRoomMode);
  const activeHotspot = useUi((s) => s.activeHotspot);
  const setActiveHotspot = useUi((s) => s.setActiveHotspot);
  const [load3d, setLoad3d] = useState(false);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const mobile = useSyncExternalStore(
    subscribeMobile,
    () => isCoarsePointer() || window.innerWidth < 768,
    () => false,
  );
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const mode = chooseRoomMode();
    setRoomMode(mode);
    if (mode !== "3d") return;

    let done = false;
    const start = () => {
      if (done) return;
      done = true;
      cleanup();
      setLoad3d(true);
    };
    const events = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
    const cleanup = () => events.forEach((e) => window.removeEventListener(e, start));
    events.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));

    let timer = 0;
    const idle = () => {
      const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      timer = window.setTimeout(() => ric(start), 7000);
    };
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
    return () => {
      cleanup();
      window.clearTimeout(timer);
      window.removeEventListener("load", idle);
    };
  }, [setRoomMode]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true), {
      threshold: 0.01,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const show3d = roomMode === "3d" && ready;

  return (
    <section
      id="sala"
      ref={sectionRef}
      aria-labelledby="sala-titulo"
      className="bg-bg relative h-[100svh] min-h-[520px] w-full overflow-hidden"
    >
      <RoomFallback interactive={!show3d} />

      {roomMode === "3d" && load3d && (
        <div
          className={clsx(
            "absolute inset-0 transition-opacity duration-700",
            show3d ? "opacity-100" : "opacity-0",
          )}
          data-testid="room-3d"
        >
          <RoomCanvas visible={visible} mobile={mobile} onReady={onReady} />
        </div>
      )}

      {/* Capa de texto y acciones */}
      <div className="from-bg/90 via-bg/50 pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b to-transparent px-4 pt-24 pb-16 sm:px-8">
        <p className="eyebrow">{business.brand} · Villa Olímpica, Cartagena</p>
        <h1 id="sala-titulo" className="font-display chrome-text text-5xl leading-none sm:text-7xl">
          {business.name}
        </h1>
        <p className="mt-3 max-w-md text-sm text-white/70 sm:text-base">
          Entra a la sala. Toca los círculos de luz: el de la silla agenda tu cita, el del televisor pone la
          música y el del espejo muestra los cortes.
        </p>
        <div className="pointer-events-auto mt-3">
          <OpenStatus />
        </div>
      </div>

      {show3d && !activeHotspot && (
        <p className="bg-bg/70 text-muted pointer-events-none absolute top-1/2 right-4 hidden items-center gap-2 rounded-full px-3 py-1 text-xs sm:flex">
          <Hand className="size-4" aria-hidden="true" /> Arrastra para mirar alrededor
        </p>
      )}

      {show3d && activeHotspot && (
        <button
          type="button"
          onClick={() => setActiveHotspot(null)}
          className="btn btn-ghost absolute top-24 right-4 z-30 sm:right-8"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Volver a la sala
        </button>
      )}

      <nav
        aria-label="Acciones de la sala"
        className="from-bg via-bg/80 absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t to-transparent px-4 pt-10 pb-20 sm:px-8 sm:pb-24"
      >
        <ul className="flex snap-x gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible">
          {hotspots.map((h) => (
            <li key={h.id} className="shrink-0 snap-start">
              <button
                type="button"
                className={clsx("chip", activeHotspot === h.id && "chip-active")}
                aria-pressed={activeHotspot === h.id}
                onClick={() => runHotspot(h.id)}
              >
                {h.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
