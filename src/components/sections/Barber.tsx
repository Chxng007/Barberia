import Image from "next/image";
import { business } from "@/data/business";
import { Reveal } from "./Reveal";

/** El barbero: solo con datos confirmados (src/data/business.ts). */
export function Barber() {
  const hasStory = business.barberStory.length > 0;
  return (
    <section id="barbero" aria-labelledby="barbero-titulo" className="section">
      <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
        <Reveal>
          <Image
            src="/marca/estacion.jpg"
            alt="La estación de trabajo: caja de herramientas negra con ocho máquinas de corte listas, ceras y lociones en la repisa"
            width={1200}
            height={1600}
            sizes="(min-width: 768px) 45vw, 100vw"
            className="border-line aspect-[4/5] w-full rounded-3xl border object-cover"
          />
        </Reveal>
        <Reveal delay={0.08}>
          <p className="eyebrow">El barbero</p>
          <h2 id="barbero-titulo" className="section-title">
            {business.barberName || business.brand}
          </h2>
          {hasStory ? (
            business.barberStory.map((p) => (
              <p key={p} className="text-muted mt-4">
                {p}
              </p>
            ))
          ) : (
            <p className="text-muted mt-4">Muy pronto, la historia de quien está detrás de la silla.</p>
          )}
          {business.specialties.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Especialidades">
              {business.specialties.map((s) => (
                <li key={s} className="chip">
                  {s}
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </div>
    </section>
  );
}
