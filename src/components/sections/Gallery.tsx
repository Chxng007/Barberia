"use client";

import Image from "next/image";
import { useState } from "react";
import clsx from "clsx";
import { cuts, styleLabels, type CutStyle } from "@/data/gallery";
import { useUi } from "@/store/useUi";
import { Reveal } from "./Reveal";

const filters = ["todos", ...(Object.keys(styleLabels) as CutStyle[])] as const;
type Filter = (typeof filters)[number];

/** Galería masonry con filtro por estilo; abre el lightbox. */
export function Gallery() {
  const [filter, setFilter] = useState<Filter>("todos");
  const openModal = useUi((s) => s.openModal);
  const visible = cuts.filter((c) => filter === "todos" || c.styles.includes(filter));

  return (
    <section id="cortes" aria-labelledby="cortes-titulo" className="section">
      <Reveal>
        <p className="eyebrow">Trabajos reales</p>
        <h2 id="cortes-titulo" className="section-title">
          Cortes
        </h2>
      </Reveal>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filtrar por estilo">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            className={clsx("chip", filter === f && "chip-active")}
            onClick={() => setFilter(f)}
          >
            {f === "todos" ? "Todos" : styleLabels[f]}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {visible.length} fotos
      </p>
      <ul className="mt-6 columns-2 gap-3 sm:gap-4 md:columns-3">
        {visible.map((c, i) => (
          <li key={c.id} className="mb-3 break-inside-avoid sm:mb-4">
            <button
              type="button"
              className="group border-line relative block w-full overflow-hidden rounded-2xl border"
              onClick={() => openModal({ id: "gallery", index: cuts.indexOf(c) })}
            >
              <Image
                src={c.src}
                alt={c.alt}
                width={c.width}
                height={c.height}
                sizes="(min-width: 768px) 33vw, 50vw"
                className={clsx(
                  "w-full object-cover transition duration-500 group-hover:scale-[1.03]",
                  i % 3 === 1 ? "aspect-[3/5]" : "aspect-[3/4]",
                )}
              />
              <span className="text-ink absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-left text-xs">
                {c.styles.map((s) => styleLabels[s]).join(" · ")}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
