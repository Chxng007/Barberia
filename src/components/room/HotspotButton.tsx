"use client";

import clsx from "clsx";
import type { HotspotDef } from "@/data/room";
import { useUi } from "@/store/useUi";
import { runHotspot } from "./actions";

/**
 * Zona interactiva invisible sobre cada objeto (sin puntos que tapen la sala).
 * Su etiqueta aparece al pasar el puntero por el objeto, al pasar el mouse o al llegar con Tab.
 */
export function HotspotButton({ hotspot, className }: { hotspot: HotspotDef; className?: string }) {
  const hovered = useUi((s) => s.hoveredHotspot === hotspot.id);
  return (
    <button
      type="button"
      className={clsx("hotspot group", hovered && "is-hovered", className)}
      aria-label={`${hotspot.label}. ${hotspot.description}`}
      data-hotspot={hotspot.id}
      onClick={() => runHotspot(hotspot.id)}
    >
      <span className="hotspot-label" aria-hidden="true">
        {hotspot.label}
      </span>
    </button>
  );
}
