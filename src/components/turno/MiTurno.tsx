"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarCheck, Check, LoaderCircle, Scissors, Users, X } from "lucide-react";
import { business } from "@/data/business";
import { formatDayLong, timeLabel } from "@/lib/agenda";
import { whatsappUrl } from "@/lib/whatsapp";
import type { TurnoView } from "@/lib/turno";
import { AlertButton } from "./AlertButton";

const REFRESH_MS = 20_000;

export function MiTurno({ code }: { code: string }) {
  const [view, setView] = useState<TurnoView | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/turno/${code}`, { cache: "no-store" });
      const data = (await r.json()) as TurnoView & { error?: string };
      if (!r.ok) return setError(data.error ?? "No encontramos esa cita.");
      setError(null);
      setView(data);
    } catch {
      setError("Sin conexión. Reintentando…");
    }
  }, [code]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    const onVisible = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-lg flex-col justify-center px-5 py-16">
      <Link href="/" className="text-muted mb-8 inline-flex items-center gap-2 text-sm hover:text-white">
        <ArrowLeft className="size-4" aria-hidden="true" /> {business.name}
      </Link>
      <p className="eyebrow">Mi turno</p>
      <div className="card shine mt-4 p-6 sm:p-8" aria-live="polite">
        {!view && !error && (
          <p className="text-muted flex items-center gap-2">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Buscando tu cita…
          </p>
        )}
        {error && !view && <p className="text-muted">{error}</p>}
        {view && <Estado view={view} />}
      </div>
      {view?.state.kind === "en-fila" || view?.state.kind === "otro-dia" ? (
        <AlertButton code={view.code} className="mt-5" />
      ) : null}
      <p className="text-muted mt-8 text-center text-xs">
        Código <strong className="tracking-[0.3em] text-white">{code}</strong> · ¿Necesitas cambiarla?{" "}
        <a
          className="underline underline-offset-4 hover:text-white"
          href={whatsappUrl(business.whatsapp, `¡Hola! Necesito cambiar mi cita (código ${code}).`)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Escríbenos
        </a>
      </p>
    </main>
  );
}

function Estado({ view }: { view: TurnoView }) {
  const when = (
    <p className="text-muted mt-3 text-sm">
      {view.serviceName} ·{" "}
      <span className="first-letter:uppercase">{formatDayLong(view.date, view.timeZone)}</span> ·{" "}
      {timeLabel(view.date, view.time, view.timeZone)}
    </p>
  );
  const s = view.state;
  const hola = view.firstName ? `${view.firstName}, ` : "";

  if (s.kind === "en-fila") {
    const big = s.ahead === 0 ? "¡Sigues tú!" : s.ahead === 1 ? "Falta 1 turno" : `Faltan ${s.ahead} turnos`;
    return (
      <div>
        <div className="flex items-center gap-3">
          {s.ahead === 0 ? (
            <Scissors className="size-8 text-white" aria-hidden="true" />
          ) : (
            <Users className="size-8 text-white/70" aria-hidden="true" />
          )}
          <p className="font-display chrome-text text-4xl sm:text-5xl">{big}</p>
        </div>
        <p className="mt-4 text-white/80">
          {s.ahead === 0
            ? `${hola}acércate a la barbería, ya casi te toca.`
            : `${hola}${s.ahead === 1 ? "hay 1 persona" : `hay ${s.ahead} personas`} antes que tú.`}
        </p>
        {when}
        <p className="text-muted mt-4 text-xs">Se actualiza solo cada 20 segundos.</p>
      </div>
    );
  }
  if (s.kind === "otro-dia")
    return (
      <div>
        <CalendarCheck className="size-8 text-white" aria-hidden="true" />
        <p className="font-display chrome-text mt-3 text-3xl">Cita confirmada</p>
        <p className="mt-3 text-white/80">
          {hola}el día de tu cita aquí verás cuántos turnos faltan para el tuyo.
        </p>
        {when}
      </div>
    );
  if (s.kind === "atendida")
    return (
      <div>
        <Check className="size-8 text-white" aria-hidden="true" />
        <p className="font-display chrome-text mt-3 text-3xl">¡Gracias por venir!</p>
        <p className="mt-3 text-white/80">{hola}esperamos que hayas salido renovado. Te esperamos pronto.</p>
      </div>
    );
  return (
    <div>
      <X className="size-8 text-white/70" aria-hidden="true" />
      <p className="font-display mt-3 text-3xl">
        {s.kind === "cancelada" ? "Cita cancelada" : "Esta cita ya pasó"}
      </p>
      <p className="text-muted mt-3">
        Si quieres otra,{" "}
        <Link href="/#servicios" className="underline underline-offset-4 hover:text-white">
          agéndala aquí
        </Link>
        .
      </p>
      {when}
    </div>
  );
}
