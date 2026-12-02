import Image from "next/image";
import { Quote } from "lucide-react";
import { business } from "@/data/business";
import { BookButton } from "@/components/ui/BookButton";
import { Reveal } from "./Reveal";

/** El barbero: foto real de la barbería trabajando y su historia. */
export function Barber() {
  return (
    <section id="barbero" aria-labelledby="barbero-titulo" className="section">
      <Reveal>
        <p className="eyebrow">El barbero</p>
        <h2 id="barbero-titulo" className="section-title">
          {business.barberName}
        </h2>
      </Reveal>

      <Reveal delay={0.05} className="relative mt-10">
        <div className="pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-white/10 blur-3xl" aria-hidden="true" />
        <figure className="card shine relative p-2 sm:p-3">
          <Image
            src="/barbero/jhanky-en-la-silla.jpg"
            alt="Jhanky motilando a un cliente en JB Barber Shop, bajo las luces hexagonales, con la capa negra del logo de la barbería"
            width={1600}
            height={1200}
            sizes="(min-width: 1152px) 1100px, 100vw"
            className="aspect-[4/3] w-full rounded-[1.25rem] object-cover sm:aspect-[16/10]"
          />
          <figcaption className="glass absolute bottom-5 left-5 rounded-full px-4 py-2 text-xs sm:bottom-7 sm:left-7">
            En la silla, como todos los días
          </figcaption>
        </figure>
      </Reveal>

      <div className="mt-12 grid gap-10 md:grid-cols-[1.2fr_1fr] md:gap-14">
        <Reveal>
          <Quote className="size-10 text-white/30" aria-hidden="true" />
          <div className="mt-2 space-y-5 text-lg leading-relaxed text-white/80">
            {business.barberStory.map((p, i) => (
              <p key={i} className={i === 0 ? "text-xl text-white sm:text-2xl" : undefined}>
                {p}
              </p>
            ))}
          </div>
        </Reveal>
        <Reveal delay={0.08} className="space-y-6">
          <div className="card">
            <p className="font-display shine-text text-3xl leading-snug">“El corte termina cuando sonríes en el espejo.”</p>
            <p className="text-muted mt-3 text-sm">— {business.brand}</p>
          </div>
          <ul className="flex flex-wrap gap-2" aria-label="Lo que más se pide">
            {business.specialties.map((s) => (
              <li key={s} className="chip">
                {s}
              </li>
            ))}
          </ul>
          <BookButton className="w-full sm:w-auto">Agenda con Jhanky</BookButton>
        </Reveal>
      </div>
    </section>
  );
}
