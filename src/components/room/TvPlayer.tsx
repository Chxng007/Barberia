"use client";

import { useCallback, type RefObject } from "react";
import { Html } from "@react-three/drei";
import { Box3, Vector3, type Object3D } from "three";
import { registerHost } from "@/components/music/player";

/** Pantalla del televisor medida en el modelo (TV_Screen mira hacia −X). */
export interface ScreenRect {
  /** Centro de la pantalla, un pelo por delante del vidrio. */
  position: [number, number, number];
  /** Ancho (eje Z) y alto (eje Y) en metros. */
  width: number;
  height: number;
}

/** Mide TV_Screen en el GLB cargado: así el video siempre coincide con el marco del televisor. */
export function measureScreen(root: Object3D): ScreenRect | null {
  const screen = root.getObjectByName("TV_Screen");
  if (!screen) return null;
  const box = new Box3().setFromObject(screen);
  const center = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  return { position: [box.min.x - 0.002, center.y, center.z], width: size.z, height: size.y };
}

const PX_WIDTH = 640;

/**
 * Iframe de YouTube montado sobre la pantalla del televisor (<Html transform occlude>).
 * El reproductor lo crea player.ts cuando el usuario pide música; antes la pantalla muestra el logo.
 * El contenedor recorta todo lo que se salga (overflow hidden) para que el video no pase del marco.
 */
export function TvPlayer({
  on,
  screen,
  occluders,
}: {
  on: boolean;
  screen: ScreenRect;
  occluders: RefObject<Object3D | null>[];
}) {
  const hostRef = useCallback((el: HTMLDivElement | null) => registerHost("tv", el), []);
  const pxHeight = Math.round((PX_WIDTH * screen.height) / screen.width);
  /** drei: 1 px = distanceFactor / 400 unidades. */
  const distanceFactor = (screen.width * 400) / PX_WIDTH;
  return (
    <Html
      transform
      occlude={occluders as RefObject<Object3D>[]}
      distanceFactor={distanceFactor}
      position={screen.position}
      rotation={[0, -Math.PI / 2, 0]}
      zIndexRange={[10, 0]}
      style={{ width: PX_WIDTH, height: pxHeight, pointerEvents: "none" }}
    >
      <div
        ref={hostRef}
        className="tv-host"
        data-testid="tv-host"
        style={{ width: PX_WIDTH, height: pxHeight, opacity: on ? 1 : 0 }}
      />
    </Html>
  );
}
