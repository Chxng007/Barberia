"use client";

import { create } from "zustand";
import type { HotspotId } from "@/data/room";

export type ModalId = "booking" | "services" | "gallery" | "info";

interface ModalState {
  id: ModalId;
  /** Servicio preseleccionado (booking) o índice de foto (gallery). */
  serviceId?: string;
  index?: number;
}

export type MusicStatus = "idle" | "loading" | "playing" | "paused" | "error";

interface UiState {
  modal: ModalState | null;
  openModal: (modal: ModalState) => void;
  closeModal: () => void;

  /** Hotspot enfocado por la cámara (o null = vista libre). */
  activeHotspot: HotspotId | null;
  setActiveHotspot: (id: HotspotId | null) => void;

  /** Objeto bajo el puntero en la sala 3D (muestra su etiqueta). */
  hoveredHotspot: HotspotId | null;
  setHoveredHotspot: (id: HotspotId | null) => void;

  /** Modo de la sala: decide dónde vive el reproductor de YouTube. */
  roomMode: "pending" | "3d" | "fallback";
  setRoomMode: (mode: UiState["roomMode"]) => void;

  music: { status: MusicStatus; index: number; volume: number; muted: boolean; host: "tv" | "mini" | null };
  setMusic: (patch: Partial<UiState["music"]>) => void;
}

export const useUi = create<UiState>((set) => ({
  modal: null,
  openModal: (modal) => set({ modal }),
  closeModal: () => set({ modal: null }),

  activeHotspot: null,
  setActiveHotspot: (activeHotspot) => set({ activeHotspot }),

  hoveredHotspot: null,
  setHoveredHotspot: (hoveredHotspot) =>
    set((s) => (s.hoveredHotspot === hoveredHotspot ? s : { hoveredHotspot })),

  roomMode: "pending",
  setRoomMode: (roomMode) => set({ roomMode }),

  music: { status: "idle", index: 0, volume: 70, muted: false, host: null },
  setMusic: (patch) => set((s) => ({ music: { ...s.music, ...patch } })),
}));
