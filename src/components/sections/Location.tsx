"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import { business } from "@/data/business";
import { directionsUrl, fullAddress, mapEmbedUrl } from "@/lib/maps";
import { whatsappUrl } from "@/lib/whatsapp";
import { HoursTable } from "@/components/ui/HoursTable";
import { OpenStatus } from "@/components/ui/OpenStatus";
import { WhatsAppIcon } from "@/components/ui/WhatsAppButton";
import { Reveal } from "./Reveal";

/** Mapa embebido que solo se carga cuando se acerca a la pantalla. */
function LazyMap({ src }: { src: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setShow(true), { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="border-line bg-surface aspect-[4/3] w-full overflow-hidden rounded-3xl border">
      {show && (
        <iframe
          src={src}
          title={`Mapa de ${business.name}`}
          className="size-full grayscale hue-rotate-180 invert-[0.9]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      )}
    </div>
  );
}

export function Location() {
  const map = mapEmbedUrl();
  const directions = directionsUrl();
  return (
    <section id="ubicacion" aria-labelledby="ubicacion-titulo" className="section">
      <Reveal>
        <p className="eyebrow">Visítanos</p>
        <h2 id="ubicacion-titulo" className="section-title">
          Ubicación y horario
        </h2>
      </Reveal>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <Reveal>
          {map ? (
            <LazyMap src={map} />
          ) : (
            <div className="border-line text-muted flex aspect-[4/3] items-center justify-center rounded-3xl border border-dashed p-6 text-center">
              El mapa aparece aquí cuando se publique la dirección.
            </div>
          )}
        </Reveal>
        <Reveal delay={0.08}>
          <p className="flex items-start gap-2 text-lg">
            <MapPin className="text-accent mt-1 size-5 shrink-0" aria-hidden="true" />
            {fullAddress || "Dirección por confirmar."}
          </p>
          <div className="mt-3">
            <OpenStatus />
          </div>
          <div className="mt-6">
            <HoursTable />
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {directions && (
              <a className="btn btn-primary" href={directions} target="_blank" rel="noopener noreferrer">
                <Navigation className="size-4" aria-hidden="true" /> Cómo llegar
              </a>
            )}
            <a
              className={directions ? "btn btn-ghost" : "btn btn-primary"}
              href={whatsappUrl(business.whatsapp, `¡Hola, ${business.name}! Tengo una consulta.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon className="size-4" /> Escríbenos
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
