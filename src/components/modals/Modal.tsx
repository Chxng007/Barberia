"use client";

import { useEffect, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type DragControls,
  type PanInfo,
} from "motion/react";
import clsx from "clsx";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Texto bajo el título (aria-describedby). */
  description?: string;
  children: ReactNode;
  size?: "md" | "lg" | "xl";
  /** Oculta visualmente el encabezado (sigue accesible). */
  hideHeader?: boolean;
  testId?: string;
}

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return mobile;
}

/**
 * Base de todos los modales (Radix Dialog): foco atrapado, Esc, clic afuera, aria-labelledby y
 * scroll de fondo bloqueado. En móvil sale como hoja desde abajo y se cierra deslizando.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = "md",
  hideHeader,
  testId,
}: ModalProps) {
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const dragControls = useDragControls();

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  const contentMotion = reduced
    ? { initial: { opacity: 1 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0 } }
    : mobile
      ? {
          initial: { y: "100%" },
          animate: { y: 0 },
          exit: { y: "100%" },
          transition: { type: "spring" as const, damping: 32, stiffness: 320 },
        }
      : {
          initial: { opacity: 0, scale: 0.96 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 0.96 },
          transition: { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] as const },
        };

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.2 }}
              />
            </Dialog.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
              <Dialog.Content
                asChild
                forceMount
                {...(description ? {} : { "aria-describedby": undefined })}
                data-testid={testId}
              >
                <motion.div
                  {...contentMotion}
                  drag={mobile && !reduced ? "y" : false}
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0, bottom: 0.6 }}
                  dragListener={false}
                  dragControls={dragControls}
                  onDragEnd={onDragEnd}
                  className={clsx(
                    "modal-panel border-line bg-surface text-ink pointer-events-auto relative flex max-h-[92svh] w-full flex-col overflow-hidden border shadow-2xl shadow-black/60",
                    "rounded-t-3xl sm:rounded-3xl",
                    size === "md" && "sm:max-w-lg",
                    size === "lg" && "sm:max-w-2xl",
                    size === "xl" && "sm:max-w-5xl",
                  )}
                >
                  {mobile && <DragHandle controls={dragControls} />}
                  <div
                    className={clsx(
                      "flex items-start justify-between gap-4 px-5 pt-4 sm:px-7 sm:pt-6",
                      hideHeader && "sr-only",
                    )}
                  >
                    <div>
                      <Dialog.Title className="font-display text-ink text-2xl sm:text-3xl">
                        {title}
                      </Dialog.Title>
                      {description && (
                        <Dialog.Description className="text-muted mt-1 text-sm">
                          {description}
                        </Dialog.Description>
                      )}
                    </div>
                  </div>
                  <Dialog.Close className="icon-btn bg-bg/60 absolute top-3 right-3 z-10" aria-label="Cerrar">
                    <X className="size-5" aria-hidden="true" />
                  </Dialog.Close>
                  <div className="overflow-y-auto overscroll-contain px-5 pt-4 pb-6 sm:px-7 sm:pb-7">
                    {children}
                  </div>
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

/** Asa para arrastrar la hoja hacia abajo (móvil). */
function DragHandle({ controls }: { controls: DragControls }) {
  return (
    <div
      className="flex cursor-grab touch-none justify-center pt-3 pb-2"
      onPointerDown={(e) => controls.start(e)}
      aria-hidden="true"
    >
      <span className="bg-line h-1.5 w-12 rounded-full" />
    </div>
  );
}
