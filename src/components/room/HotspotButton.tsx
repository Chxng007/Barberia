"use client";

import clsx from "clsx";
import type { HotspotDef } from "@/data/room";
import { runHotspot } from "./actions";

/**
 * Botón circular transparente sobre cada objeto de la sala, sin texto encima para no tapar la sala.
 * Es lo único que ejecuta acciones: tocar el objeto 3D no hace nada. El nombre va en aria-label y title.
 */
export function HotspotButton({ hotspot, className }: { hotspot: HotspotDef; className?: string }) {
  return (
    <button
      type="button"
      className={clsx("hotspot", className)}
      aria-label={`${hotspot.label}. ${hotspot.description}`}
      title={hotspot.label}
      data-hotspot={hotspot.id}
      onClick={() => runHotspot(hotspot.id)}
    />
  );
}
