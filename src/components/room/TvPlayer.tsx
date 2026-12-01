"use client";

import { useCallback, type RefObject } from "react";
import { Html } from "@react-three/drei";
import type { Object3D } from "three";
import { registerHost } from "@/components/music/player";

/** Medidas de TV_Screen en el modelo (modelo/barberia.py: TVZ, TVY, TVW, TVH). Mira hacia −X. */
const SCREEN = { x: 1.562, y: 1.96, z: 1.86, width: 0.8, height: 0.46 };
const PX_WIDTH = 640;
const PX_HEIGHT = Math.round((PX_WIDTH * SCREEN.height) / SCREEN.width);
/** drei: 1 px = distanceFactor / 400 unidades. */
const DISTANCE_FACTOR = (SCREEN.width * 400) / PX_WIDTH;

/**
 * Iframe de YouTube montado sobre la pantalla del televisor (<Html transform occlude>).
 * El reproductor lo crea player.ts cuando el usuario pide música; antes la pantalla muestra el logo.
 */
export function TvPlayer({ on, occluders }: { on: boolean; occluders: RefObject<Object3D | null>[] }) {
  const hostRef = useCallback((el: HTMLDivElement | null) => registerHost("tv", el), []);
  return (
    <Html
      transform
      occlude={occluders as RefObject<Object3D>[]}
      distanceFactor={DISTANCE_FACTOR}
      position={[SCREEN.x, SCREEN.y, SCREEN.z]}
      rotation={[0, -Math.PI / 2, 0]}
      zIndexRange={[10, 0]}
      style={{ width: PX_WIDTH, height: PX_HEIGHT, pointerEvents: "none" }}
    >
      <div
        ref={hostRef}
        className="tv-host"
        data-testid="tv-host"
        style={{ width: PX_WIDTH, height: PX_HEIGHT, opacity: on ? 1 : 0, background: "#050505" }}
      />
    </Html>
  );
}
