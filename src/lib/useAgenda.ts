"use client";

import { useSyncExternalStore } from "react";
import { business, TIME_ZONE } from "@/data/business";
import type { AgendaConfig } from "./agenda";

/** Mientras llega la del servidor se usa el horario por defecto de business.ts. */
export const FALLBACK_CONFIG: AgendaConfig = {
  timeZone: TIME_ZONE,
  hours: business.hours,
  stepMinutes: 20,
  leadMinutes: 30,
  daysAhead: 14,
  closedDates: [],
};

let current: AgendaConfig | null = null;
let request: Promise<AgendaConfig | null> | null = null;
const listeners = new Set<() => void>();

function load(): Promise<AgendaConfig | null> {
  request ??= fetch("/api/agenda", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<{ config: AgendaConfig }>) : null))
    .then((data) => {
      if (data?.config) {
        current = data.config;
        listeners.forEach((l) => l());
      }
      return current;
    })
    .catch(() => null);
  return request;
}

/** Fuerza a pedir la configuración otra vez (después de guardar en el panel). */
export function refreshAgendaConfig(config?: AgendaConfig) {
  if (config) {
    current = config;
    listeners.forEach((l) => l());
  }
  request = null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!current) void load();
  return () => {
    listeners.delete(listener);
  };
}

/** Horario y reglas de la agenda que configuró el barbero. */
export function useAgendaConfig(): AgendaConfig {
  return useSyncExternalStore(
    subscribe,
    () => current ?? FALLBACK_CONFIG,
    () => FALLBACK_CONFIG,
  );
}
