"use client";

/**
 * Reproductor único de YouTube (IFrame API) compartido por el televisor 3D y la mini barra.
 * No hay autoplay con sonido: solo se crea cuando el usuario pide música.
 */
import { tracks } from "@/data/music";
import { useUi } from "@/store/useUi";

type HostKind = "tv" | "mini";

const hosts: Partial<Record<HostKind, HTMLElement>> = {};
let player: YT.Player | null = null;
let playerHost: HostKind | null = null;
let apiPromise: Promise<void> | null = null;
let ready = false;

const store = () => useUi.getState();

function loadApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  apiPromise ??= new Promise<void>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve();
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      apiPromise = null;
      reject(new Error("No se pudo cargar YouTube"));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

/** El televisor y la mini barra registran su contenedor. Se prefiere el televisor. */
export function registerHost(kind: HostKind, element: HTMLElement | null) {
  if (element) hosts[kind] = element;
  else if (hosts[kind]) {
    delete hosts[kind];
    if (playerHost === kind) destroy();
  }
}

export function currentHost(): HostKind | null {
  return playerHost;
}

function destroy() {
  player?.destroy();
  player = null;
  playerHost = null;
  ready = false;
  store().setMusic({ host: null });
  if (store().music.status !== "idle") store().setMusic({ status: "paused" });
}

function trackAt(index: number) {
  const n = tracks.length;
  return tracks[((index % n) + n) % n];
}

async function ensurePlayer(index: number): Promise<YT.Player | null> {
  if (player && ready) return player;
  const kind: HostKind | null = hosts.tv ? "tv" : hosts.mini ? "mini" : null;
  const hostEl = kind ? hosts[kind] : undefined;
  const track = trackAt(index);
  if (!kind || !hostEl || !track) return null;

  store().setMusic({ status: "loading", index, host: kind });
  await loadApi();
  const YTApi = window.YT;
  if (!YTApi) throw new Error("YouTube no disponible");

  // YouTube reemplaza el nodo: se usa un hijo creado a mano para no chocar con React.
  hostEl.replaceChildren();
  const mount = document.createElement("div");
  hostEl.appendChild(mount);
  playerHost = kind;

  return new Promise((resolve) => {
    player = new YTApi.Player(mount, {
      width: "100%",
      height: "100%",
      videoId: track.youtubeId,
      host: "https://www.youtube-nocookie.com",
      playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1, controls: 0, disablekb: 1 },
      events: {
        onReady: (e) => {
          ready = true;
          const iframe = e.target.getIframe();
          iframe.title = "Reproductor de música (YouTube)";
          iframe.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture");
          const { volume, muted } = store().music;
          e.target.setVolume(volume);
          if (muted) e.target.mute();
          e.target.playVideo();
          resolve(e.target);
        },
        onStateChange: (e) => {
          if (e.data === YTApi.PlayerState.PLAYING) store().setMusic({ status: "playing" });
          else if (e.data === YTApi.PlayerState.PAUSED) store().setMusic({ status: "paused" });
          else if (e.data === YTApi.PlayerState.ENDED) void next();
        },
        onError: () => {
          // Video no disponible en la región o retirado: pasar al siguiente.
          void next();
        },
      },
    });
  });
}

export async function play(index = store().music.index) {
  try {
    const wasReady = Boolean(player && ready);
    const p = await ensurePlayer(index);
    if (!p) return;
    const track = trackAt(index);
    if (wasReady && track && index !== store().music.index) p.loadVideoById(track.youtubeId);
    else if (wasReady) p.playVideo();
    store().setMusic({ index: ((index % tracks.length) + tracks.length) % tracks.length });
  } catch {
    store().setMusic({ status: "error" });
  }
}

export function pause() {
  player?.pauseVideo();
}

export function toggle() {
  if (store().music.status === "playing") pause();
  else void play();
}

export async function next() {
  const index = (store().music.index + 1) % tracks.length;
  if (player && ready) {
    const track = trackAt(index);
    if (track) player.loadVideoById(track.youtubeId);
    store().setMusic({ index });
  } else await play(index);
}

export async function prev() {
  const index = (store().music.index - 1 + tracks.length) % tracks.length;
  if (player && ready) {
    const track = trackAt(index);
    if (track) player.loadVideoById(track.youtubeId);
    store().setMusic({ index });
  } else await play(index);
}

export function setVolume(volume: number) {
  const v = Math.max(0, Math.min(100, Math.round(volume)));
  store().setMusic({ volume: v, muted: v === 0 });
  if (player && ready) {
    player.setVolume(v);
    if (v === 0) player.mute();
    else player.unMute();
  }
}
