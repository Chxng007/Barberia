/** Detección de capacidades del navegador (solo cliente). */

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

interface NavigatorExtras {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

/** Equipos de bajo rendimiento o con ahorro de datos. */
export function isLowEndDevice(): boolean {
  const nav = navigator as Navigator & NavigatorExtras;
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 4;
  return cores <= 2 || memory <= 2 || nav.connection?.saveData === true;
}

export function isCoarsePointer(): boolean {
  return window.matchMedia("(pointer: coarse)").matches;
}

export type RoomMode = "3d" | "fallback";

/** Decide si mostrar la sala en 3D o el póster con hotspots. */
export function chooseRoomMode(): RoomMode {
  if (prefersReducedMotion() || isLowEndDevice() || !hasWebGL()) return "fallback";
  return "3d";
}
