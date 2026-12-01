"use client";

import { Clock, Scissors } from "lucide-react";
import { priceLabel, services } from "@/data/services";
import { useUi } from "@/store/useUi";
import { Reveal } from "./Reveal";

export function Services() {
  const openModal = useUi((s) => s.openModal);
  return (
    <section id="servicios" aria-labelledby="servicios-titulo" className="section">
      <Reveal>
        <p className="eyebrow">Lo que hacemos</p>
        <h2 id="servicios-titulo" className="section-title">
          Servicios y precios
        </h2>
      </Reveal>
      <ul className="mt-8 grid gap-4 sm:grid-cols-3">
        {services.map((s, i) => (
          <li key={s.id}>
            <Reveal delay={i * 0.06} className="card flex h-full flex-col">
              <Scissors className="text-accent size-6" aria-hidden="true" />
              <h3 className="font-display mt-4 text-2xl">{s.name}</h3>
              {s.description && <p className="text-muted mt-1 text-sm">{s.description}</p>}
              <div className="mt-auto pt-6">
                {s.minutes !== null && (
                  <p className="text-muted flex items-center gap-1 text-sm">
                    <Clock className="size-4" aria-hidden="true" /> {s.minutes} min
                  </p>
                )}
                <p className="text-accent text-lg font-semibold">{priceLabel(s)}</p>
                <button
                  type="button"
                  className="btn btn-ghost mt-4 w-full"
                  onClick={() => openModal({ id: "booking", serviceId: s.id })}
                >
                  Agendar <span className="sr-only">{s.name}</span>
                </button>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
