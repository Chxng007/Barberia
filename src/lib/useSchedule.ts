"use client";

import { useEffect, useSyncExternalStore } from "react";
import { scheduleSource } from "@/data/business";
import { msUntilMidnight, resolveTimeZone, type ScheduleConfig } from "./schedule";

/** Configuración de la agenda, o null si el horario/duración aún no se publicaron. */
export function getScheduleConfig(): ScheduleConfig | null {
  const { hours, slotMinutes, timeZone, leadMinutes } = scheduleSource;
  if (!hours || !slotMinutes) return null;
  return { hours, slotMinutes, leadMinutes, timeZone: resolveTimeZone(timeZone) };
}

// Reloj compartido: avisa cada minuto y justo a la medianoche del negocio (la agenda se reinicia sola).
let snapshot: Date | null = null;
const listeners = new Set<() => void>();
let interval = 0;
let midnight = 0;
let clockZone: string | null = null;

function emit() {
  snapshot = new Date();
  listeners.forEach((l) => l());
}

function scheduleMidnight() {
  window.clearTimeout(midnight);
  if (!clockZone) return;
  midnight = window.setTimeout(
    () => {
      emit();
      scheduleMidnight();
    },
    msUntilMidnight(new Date(), clockZone) + 50,
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    snapshot = new Date();
    interval = window.setInterval(emit, 60_000);
    scheduleMidnight();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.clearInterval(interval);
      window.clearTimeout(midnight);
    }
  };
}

const getSnapshot = () => snapshot ?? (snapshot = new Date());
const getServerSnapshot = () => null;

/** Hora actual (null durante el render del servidor). */
function setClockZone(timeZone: string | null) {
  if (!timeZone || clockZone === timeZone) return;
  clockZone = timeZone;
  if (listeners.size > 0) scheduleMidnight();
}

export function useNow(timeZone: string | null): Date | null {
  useEffect(() => setClockZone(timeZone), [timeZone]);
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
