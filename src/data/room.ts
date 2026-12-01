import generated from "./room.generated.json";

export type Vec3 = [number, number, number];
export type HotspotId = "chair" | "tv" | "gallery" | "counter" | "door";

export interface HotspotDef {
  id: HotspotId;
  /** Nombre del objeto en el GLB. */
  object: string;
  label: string;
  description: string;
  /** Punto del hotspot (coordenadas del modelo, metros). */
  position: Vec3;
  /** Enfoque: punto al que mira la cámara y acercamiento (× zoom de la vista general). */
  view: { target: Vec3; zoom: number };
}

/** Cámara isométrica del diorama (debe coincidir con modelo/barberia.py → meta.json). */
export const camera = {
  target: generated.camera.target as Vec3,
  dir: generated.camera.dir as Vec3,
  dist: generated.camera.dist,
  /** Ancho visible (m) en pantallas horizontales y verticales. */
  orthoDesktop: generated.camera.orthoDesktop,
  orthoMobile: generated.camera.orthoMobile,
  /** Corrimiento horizontal en pantallas anchas (igual a shift_x de Blender en el póster). */
  shiftDesktop: generated.camera.shiftDesktop,
  /** Giro permitido alrededor de la vista inicial (no se ve por los lados abiertos). */
  minAzimuth: (-85 * Math.PI) / 180,
  maxAzimuth: (-8 * Math.PI) / 180,
  minPolar: (35 * Math.PI) / 180,
  maxPolar: (70 * Math.PI) / 180,
};

/** Zoom ortográfico que encaja el diorama igual que el póster (modo "contain"). */
export function fitZoom(width: number, height: number): number {
  if (width / height >= 1)
    return Math.min(width / camera.orthoDesktop, height / ((camera.orthoDesktop * 9) / 16));
  return Math.min(width / camera.orthoMobile, height / ((camera.orthoMobile * 16) / 9));
}

export const hotspots: HotspotDef[] = [
  {
    id: "chair",
    object: "Chair",
    label: "Agendar turno",
    description: "La silla: reserva tu turno de hoy",
    position: [0.42, 1.15, -0.42],
    view: { target: [0.45, 0.85, -0.45], zoom: 2.1 },
  },
  {
    id: "tv",
    object: "TV_Screen",
    label: "Música",
    description: "El televisor: pon la música de la barbería",
    position: [1.56, 1.96, 1.86],
    view: { target: [1.45, 1.75, 1.86], zoom: 2.3 },
  },
  {
    id: "gallery",
    object: "Mirror",
    label: "Cortes",
    description: "El espejo: mira cortes reales",
    position: [1.62, 1.35, -0.15],
    view: { target: [1.4, 1.3, -0.15], zoom: 2.2 },
  },
  {
    id: "counter",
    object: "Counter",
    label: "Servicios y precios",
    description: "La caja de máquinas: servicios y precios",
    position: [1.3, 1.25, -1.42],
    view: { target: [1.3, 1.1, -1.42], zoom: 2.6 },
  },
  {
    id: "door",
    object: "Door",
    label: "Cómo llegar",
    description: "La puerta: ubicación y horario",
    position: [-0.93, 1.2, -2.22],
    view: { target: [-0.9, 1.1, -2.2], zoom: 2.2 },
  },
];

export interface PosterHotspot {
  left: number;
  top: number;
  visible: boolean;
}

/** Posiciones de los hotspots sobre los pósters (calculadas en Blender con la misma cámara). */
export const posterHotspots = generated.hotspots as Record<
  "desktop" | "mobile",
  Record<HotspotId, PosterHotspot>
>;
export const lightmapScale: number = generated.lightmapScale;
/** Cambia con cada modelo regenerado (evita servir uno viejo desde la caché). */
export const assetVersion: string = generated.version;
