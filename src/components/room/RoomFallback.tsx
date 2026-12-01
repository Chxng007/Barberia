import { getImageProps } from "next/image";
import { assetVersion, hotspots, posterHotspots } from "@/data/room";
import { HotspotButton } from "./HotspotButton";

const alt =
  "La sala de JB Barber Shop en 3D vista desde arriba: silla de barbero negra sobre tapete, sofá negro, puerta negra, sillas de espera, caja de máquinas, espejos, aire acondicionado y televisor sobre paredes de piedra gris";

/**
 * Póster de la sala (LCP) con los mismos hotspots posicionados en porcentaje.
 * Es la vista mientras carga el 3D y el respaldo sin WebGL / con menos movimiento.
 * La caja usa "cover" calculado a mano para que los porcentajes coincidan con la imagen.
 */
export function RoomFallback({ interactive }: { interactive: boolean }) {
  const common = {
    alt,
    loading: "eager" as const,
    sizes: "(min-aspect-ratio: 1/1) min(100vw, 177.78svh), min(100vw, 56.25svh)",
  };
  const {
    props: { srcSet: desktopSet },
  } = getImageProps({ ...common, src: `/sala/poster-${assetVersion}.webp`, width: 1600, height: 900 });
  const {
    props: { srcSet: mobileSet, ...img },
  } = getImageProps({ ...common, src: `/sala/poster-movil-${assetVersion}.webp`, width: 720, height: 1280 });

  return (
    <div className="absolute inset-0 overflow-hidden" data-testid="room-fallback">
      <div className="poster-box">
        <picture>
          <source media="(min-aspect-ratio: 1/1)" srcSet={desktopSet} />
          <source media="(max-aspect-ratio: 1/1)" srcSet={mobileSet} />
          {/* eslint-disable-next-line jsx-a11y/alt-text -- alt viene en img */}
          <img
            {...img}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="size-full object-contain"
          />
        </picture>
        {interactive &&
          hotspots.map((h) => {
            const d = posterHotspots.desktop[h.id];
            if (!d.visible) return null;
            return (
              <div
                key={h.id}
                className="poster-hotspot only-landscape"
                style={{ left: `${d.left}%`, top: `${d.top}%` }}
              >
                <HotspotButton hotspot={h} />
              </div>
            );
          })}
        {interactive &&
          hotspots.map((h) => {
            const m = posterHotspots.mobile[h.id];
            if (!m.visible) return null;
            return (
              <div
                key={h.id}
                className="poster-hotspot only-portrait"
                style={{ left: `${m.left}%`, top: `${m.top}%` }}
              >
                <HotspotButton hotspot={h} />
              </div>
            );
          })}
      </div>
    </div>
  );
}
