"use client";

import type { HotspotId } from "@/data/room";
import { useUi } from "@/store/useUi";
import { play } from "@/components/music/player";
import { prefersReducedMotion } from "@/lib/device";

/** Tiempo del viaje de cámara antes de abrir la acción (ms). */
const CAMERA_TRAVEL_MS = 750;

export function scrollToSection(id: string) {
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
}

/**
 * Acción de cada hotspot. En 3D la cámara viaja primero al objeto; en el respaldo se abre al instante.
 * La música arranca en el mismo clic (gesto del usuario) para que el navegador permita el sonido.
 */
export function runHotspot(id: HotspotId) {
  const ui = useUi.getState();
  const in3d = ui.roomMode === "3d";
  ui.setActiveHotspot(id);

  if (id === "tv") {
    void play();
    return;
  }

  const open = () => {
    const s = useUi.getState();
    if (id === "chair") s.openModal({ id: "booking" });
    else if (id === "counter") s.openModal({ id: "services" });
    else if (id === "gallery") s.openModal({ id: "gallery", index: 0 });
    else if (id === "door") s.openModal({ id: "info" });
  };
  if (in3d) window.setTimeout(open, CAMERA_TRAVEL_MS);
  else open();
}
