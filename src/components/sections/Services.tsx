"use client";

import clsx from "clsx";
import { ArrowUpRight, Clock } from "lucide-react";
import { durationLabel, priceShort, services } from "@/data/services";
import { useUi } from "@/store/useUi";
import { ServiceIcon } from "@/components/ui/ServiceIcon";
import { Reveal } from "./Reveal";

/** Lista de precios (la misma del afiche de la barbería). Cada tarjeta abre la agenda con ese servicio. */
export function Services() {
  const openModal = useUi((s) => s.openModal);
  return (
    <section id="servicios" aria-labelledby="servicios-titulo" className="section">
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Lista de precios</p>
          <h2 id="servicios-titulo" className="section-title">
            Servicios y precios
          </h2>
        </div>
        <p className="text-muted max-w-sm text-sm">
          Toca un servicio y agéndalo aquí mismo: eliges día y hora y queda reservado al instante.
        </p>
      </Reveal>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {services.map((s, i) => (
          <li key={s.id} className={clsx(s.featured && "lg:col-span-2", s.icon === "color" && "sm:col-span-2 lg:col-span-4")}>
            <Reveal delay={i * 0.05} className="h-full">
              <button
                type="button"
                className={clsx(
                  "card shine group flex h-full w-full flex-col text-left hover:-translate-y-1 hover:bg-white/[0.07]",
                  s.featured && "min-h-56",
                )}
                onClick={() => openModal({ id: "booking", serviceId: s.id })}
              >
                <span className="flex items-start justify-between">
                  <span className="icon-orb size-12">
                    <ServiceIcon kind={s.icon} className="size-5" />
                  </span>
                  {s.featured && <span className="status-tag">El más pedido</span>}
                </span>
                <span className={clsx("font-display mt-5 block", s.featured ? "text-3xl" : "text-2xl")}>{s.name}</span>
                <span className="text-muted mt-1 block text-sm">{s.description}</span>
                <span className="mt-auto flex items-end justify-between gap-3 pt-6">
                  <span>
                    <span className={clsx("chrome-text font-display block leading-none", s.featured ? "text-5xl" : "text-4xl")}>
                      {priceShort(s)}
                    </span>
                    <span className="text-muted mt-2 flex items-center gap-1 text-xs">
                      <Clock className="size-3" aria-hidden="true" /> {durationLabel(s.minutes)}
                    </span>
                  </span>
                  <span className="grid size-11 place-items-center rounded-full border border-white/20 transition group-hover:bg-white group-hover:text-black">
                    <ArrowUpRight className="size-5" aria-hidden="true" />
                    <span className="sr-only">Agendar {s.name}</span>
                  </span>
                </span>
              </button>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
