"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cuts, styleLabels } from "@/data/gallery";
import { Modal } from "./Modal";

/** Lightbox de cortes: flechas del teclado, botones y deslizamiento. */
export function GalleryLightbox({
  open,
  onClose,
  startIndex = 0,
}: {
  open: boolean;
  onClose: () => void;
  startIndex?: number;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Cortes" size="xl" testId="gallery-modal">
      <LightboxContent startIndex={startIndex} />
    </Modal>
  );
}

function LightboxContent({ startIndex }: { startIndex: number }) {
  const [index, setIndex] = useState(startIndex);
  const [dir, setDir] = useState(1);
  const reduced = useReducedMotion();
  const n = cuts.length;
  const cut = cuts[index];
  const go = useCallback(
    (delta: number) => {
      setDir(delta);
      setIndex((i) => (i + delta + n) % n);
    },
    [n],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  if (!cut) return null;

  return (
    <>
      <p className="text-muted -mt-2 mb-3 text-sm" aria-live="polite">
        Foto {index + 1} de {n}
      </p>
      <div className="bg-bg relative mx-auto aspect-[3/4] max-h-[64svh] w-auto overflow-hidden rounded-2xl">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={cut.id}
            className="absolute inset-0"
            custom={dir}
            initial={reduced ? false : { opacity: 0, x: dir * 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, x: dir * -60 }}
            transition={{ duration: reduced ? 0 : 0.25 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.4}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) go(1);
              else if (info.offset.x > 60) go(-1);
            }}
          >
            <Image
              src={cut.src}
              alt={cut.alt}
              fill
              sizes="(min-width: 640px) 48svh, 90vw"
              className="object-cover"
              draggable={false}
            />
          </motion.div>
        </AnimatePresence>
        <button
          type="button"
          className="icon-btn bg-bg/70 absolute top-1/2 left-2 -translate-y-1/2"
          onClick={() => go(-1)}
          aria-label="Foto anterior"
        >
          <ChevronLeft className="size-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-btn bg-bg/70 absolute top-1/2 right-2 -translate-y-1/2"
          onClick={() => go(1)}
          aria-label="Foto siguiente"
        >
          <ChevronRight className="size-6" aria-hidden="true" />
        </button>
      </div>
      <p className="text-muted mt-3 text-center text-sm">
        {cut.styles.map((s) => styleLabels[s]).join(" · ")} — {cut.alt}
      </p>
      <ul className="mt-3 flex justify-center gap-2" aria-label="Miniaturas">
        {cuts.map((c, i) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => go(i - index)}
              aria-label={`Ver foto ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              className={clsx(
                "relative block size-12 overflow-hidden rounded-lg border-2",
                i === index ? "border-accent" : "border-transparent opacity-70",
              )}
            >
              <Image src={c.src} alt="" fill sizes="48px" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
