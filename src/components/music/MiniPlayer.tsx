"use client";

import { useCallback } from "react";
import clsx from "clsx";
import { Music2, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { tracks } from "@/data/music";
import { useUi } from "@/store/useUi";
import { next, prev, registerHost, setVolume, toggle } from "./player";
import { runHotspot } from "@/components/room/actions";

/** Mini barra de música fuera de la sala. Sin 3D, también aloja el video. */
export function MiniPlayer() {
  const music = useUi((s) => s.music);
  const roomMode = useUi((s) => s.roomMode);
  const hostRef = useCallback((el: HTMLDivElement | null) => registerHost("mini", el), []);
  const track = tracks[music.index];
  const started = music.status !== "idle";
  const playing = music.status === "playing";
  const videoHere = started && music.host === "mini";

  const start = () => {
    // En 3D la cámara va al televisor; sin 3D suena aquí mismo.
    if (roomMode === "3d") runHotspot("tv");
    else toggle();
  };

  return (
    <div
      className="border-line bg-surface/95 text-ink fixed bottom-4 left-4 z-40 max-w-[calc(100vw-11rem)] rounded-2xl border shadow-lg shadow-black/40 backdrop-blur sm:bottom-6 sm:left-6"
      role="region"
      aria-label="Música"
    >
      <div
        ref={hostRef}
        className={clsx(
          "overflow-hidden rounded-t-2xl",
          videoHere ? "aspect-video w-[min(356px,calc(100vw-11rem))]" : "h-0 w-0",
        )}
        data-testid="mini-host"
      />
      {!started ? (
        <button
          type="button"
          className="flex items-center gap-2 px-4 py-3 text-sm font-semibold"
          onClick={start}
        >
          <Music2 className="text-accent size-4" aria-hidden="true" /> Poner música
        </button>
      ) : (
        <div className="flex items-center gap-1 px-2 py-2">
          <button
            type="button"
            className="icon-btn"
            onClick={() => void prev()}
            aria-label="Canción anterior"
          >
            <SkipBack className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn text-accent"
            onClick={toggle}
            aria-label={playing ? "Pausar" : "Reproducir"}
          >
            {playing ? (
              <Pause className="size-5" aria-hidden="true" />
            ) : (
              <Play className="size-5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => void next()}
            aria-label="Siguiente canción"
          >
            <SkipForward className="size-4" aria-hidden="true" />
          </button>
          <div className="mx-1 max-w-40 min-w-0 sm:max-w-56" aria-live="polite">
            <p className="truncate text-xs font-semibold" data-testid="track-title">
              {music.status === "loading"
                ? "Cargando…"
                : music.status === "error"
                  ? "No se pudo cargar"
                  : track?.title}
            </p>
            <p className="text-muted truncate text-xs">{track?.artist}</p>
          </div>
          <button
            type="button"
            className="icon-btn hidden sm:inline-flex"
            onClick={() => setVolume(music.muted ? 70 : 0)}
            aria-label={music.muted ? "Activar sonido" : "Silenciar"}
          >
            {music.muted ? (
              <VolumeX className="size-4" aria-hidden="true" />
            ) : (
              <Volume2 className="size-4" aria-hidden="true" />
            )}
          </button>
          <label className="hidden items-center sm:flex">
            <span className="sr-only">Volumen</span>
            <input
              type="range"
              min={0}
              max={100}
              value={music.muted ? 0 : music.volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="volume w-20"
            />
          </label>
        </div>
      )}
    </div>
  );
}
