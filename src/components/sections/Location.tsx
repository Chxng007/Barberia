"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import { business } from "@/data/business";
import { directionsUrl, mapEmbedUrl } from "@/lib/maps";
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
    <div ref={ref} className="card aspect-[4/3] w-full p-2">
      {show && (
        <iframe
          src={src}
          title={`Mapa de ${business.name}`}
          className="size-full rounded-[1.25rem] grayscale invert-[0.92] contrast-[0.9]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      )}
    </div>
  );
}

export function Location() {
  return (
    <section id="ubicacion" aria-labelledby="ubicacion-titulo" className="section">
      <Reveal>
        <p className="eyebrow">Visítanos</p>
        <h2 id="ubicacion-titulo" className="section-title">
          Ubicación y horario
        </h2>
      </Reveal>
      <div className="mt-10 grid gap-8 md:grid-cols-[1.3fr_1fr]">
        <Reveal>
          <LazyMap src={mapEmbedUrl()} />
        </Reveal>
        <Reveal delay={0.08} className="card space-y-6">
          <p className="flex items-start gap-3">
            <span className="icon-orb">
              <MapPin className="size-4" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-lg font-semibold">{business.address}</span>
              <span className="text-muted">
                {business.neighborhood} · {business.city}
              </span>
            </span>
          </p>
          <OpenStatus />
          <HoursTable />
          <div className="hairline" />
          <div className="flex flex-wrap gap-2">
            <a className="btn btn-primary" href={directionsUrl()} target="_blank" rel="noopener noreferrer">
              <Navigation className="size-4" aria-hidden="true" /> Cómo llegar
            </a>
            <a
              className="btn btn-ghost"
              href={whatsappUrl(business.whatsapp, `¡Hola, ${business.name}! Tengo una consulta.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon className="size-4" /> Consultas
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
