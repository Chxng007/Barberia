"use client";

import Image from "next/image";
import { useState } from "react";
import clsx from "clsx";
import { Maximize2 } from "lucide-react";
import { cuts, styleLabels, type CutStyle } from "@/data/gallery";
import { useUi } from "@/store/useUi";
import { BookButton } from "@/components/ui/BookButton";
import { Reveal } from "./Reveal";

const filters = ["todos", ...(Object.keys(styleLabels) as CutStyle[])] as const;
type Filter = (typeof filters)[number];

const WORDS = ["Fade", "Mullet", "Afro", "Barba", "Rizos", "Taper", "Diseños", "Burst fade"];

/** Cortes reales: cinta animada, filtros y un mosaico que pasa de gris a color al tocarlo. */
export function Gallery() {
  const [filter, setFilter] = useState<Filter>("todos");
  const openModal = useUi((s) => s.openModal);
  const visible = cuts.filter((c) => filter === "todos" || c.styles.includes(filter));

  return (
    <section id="cortes" aria-labelledby="cortes-titulo" className="relative overflow-x-clip py-20 sm:py-28">
      {/* Cinta con los estilos, en letras gigantes */}
      <div className="relative -rotate-2 overflow-hidden border-y border-white/10 bg-white/[0.03] py-4 backdrop-blur" aria-hidden="true">
        <div className="marquee-track flex w-max gap-10 whitespace-nowrap">
          {[...WORDS, ...WORDS].map((w, i) => (
            <span
              key={i}
              className={clsx(
                "font-display text-4xl uppercase sm:text-6xl",
                i % 2 ? "text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.45)]" : "chrome-text",
              )}
            >
              {w} <span className="text-white/30">✦</span>
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Trabajos reales</p>
            <h2 id="cortes-titulo" className="section-title">
              Cortes que hablan solos
            </h2>
          </div>
          <div className="glass flex flex-wrap gap-1 rounded-full p-1" role="group" aria-label="Filtrar por estilo">
            {filters.map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                className={clsx(
                  "min-h-10 rounded-full px-4 text-sm transition",
                  filter === f ? "bg-white text-black shadow-[0_0_24px_rgba(255,255,255,0.35)]" : "text-white/70 hover:text-white",
                )}
                onClick={() => setFilter(f)}
              >
                {f === "todos" ? "Todos" : styleLabels[f]}
              </button>
            ))}
          </div>
        </Reveal>
        <p className="sr-only" aria-live="polite">
          {visible.length} fotos
        </p>

        <ul className="mt-10 grid auto-rows-[170px] grid-cols-2 gap-3 sm:auto-rows-[210px] sm:gap-4 md:grid-cols-4">
          {visible.map((c, i) => (
            <li
              key={c.id}
              className={clsx(
                "row-span-2",
                i === 0 && "col-span-2 md:row-span-3",
                i === 3 && visible.length > 4 && "md:col-span-2",
              )}
            >
              <button
                type="button"
                className="group shine relative block size-full overflow-hidden rounded-3xl border border-white/10"
                onClick={() => openModal({ id: "gallery", index: cuts.indexOf(c) })}
              >
                <Image
                  src={c.src}
                  alt={c.alt}
                  fill
                  sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 50vw"}
                  className="object-cover grayscale-[0.85] transition duration-700 group-hover:scale-105 group-hover:grayscale-0 group-focus-visible:grayscale-0"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                <span className="font-display absolute top-3 left-4 text-5xl text-white/15 transition group-hover:text-white/40 sm:text-6xl">
                  {String(cuts.indexOf(c) + 1).padStart(2, "0")}
                </span>
                <span className="glass absolute top-3 right-3 grid size-9 place-items-center rounded-full opacity-0 transition group-hover:opacity-100">
                  <Maximize2 className="size-4" aria-hidden="true" />
                </span>
                <span className="absolute inset-x-0 bottom-0 flex flex-wrap gap-1.5 p-3 sm:p-4">
                  {c.styles.map((s) => (
                    <span key={s} className="rounded-full border border-white/25 bg-black/40 px-2.5 py-1 text-[11px] tracking-wider uppercase backdrop-blur-md">
                      {styleLabels[s]}
                    </span>
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <Reveal className="mt-10 flex flex-wrap items-center justify-center gap-3 text-center">
          <p className="text-muted">¿Te gustó alguno? Muéstraselo a Jhanky en tu cita.</p>
          <BookButton>Quiero ese corte</BookButton>
        </Reveal>
      </div>
    </section>
  );
}
