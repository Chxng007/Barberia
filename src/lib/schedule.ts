/**
 * Agenda del día: funciones puras, sin dependencias de React.
 * Todas reciben `now` para poder probarlas con un reloj simulado.
 */
import { TZDate } from "@date-fns/tz";

export interface DayHours {
  /** "HH:mm" en la zona horaria del negocio. */
  open: string;
  /** "HH:mm". El último turno debe terminar a esta hora o antes. */
  close: string;
}

/** 0 = domingo … 6 = sábado. `null` = cerrado. */
export type WeeklyHours = Record<0 | 1 | 2 | 3 | 4 | 5 | 6, DayHours | null>;

export interface ScheduleConfig {
  timeZone: string;
  hours: WeeklyHours;
  slotMinutes: number;
  /** Margen mínimo (minutos) entre ahora y el inicio de un turno reservable. */
  leadMinutes: number;
}

export interface Slot {
  /** "HH:mm" en la zona del negocio. */
  key: string;
  /** Etiqueta legible, ej. "4:40 p. m." */
  label: string;
  start: Date;
  disabled: boolean;
}

export type DayStatus = "open" | "before-open" | "closed-for-today" | "day-off";

export interface DayAgenda {
  /** "yyyy-MM-dd" en la zona del negocio. */
  dateKey: string;
  weekday: number;
  status: DayStatus;
  slots: Slot[];
  /** Próximo día con atención (para "Hoy ya cerramos"). */
  next: { weekday: number; hours: DayHours; daysAhead: number } | null;
}

export const WEEKDAYS_ES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;

const pad = (n: number) => String(n).padStart(2, "0");

export function parseHHmm(value: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) throw new Error(`Hora inválida: ${value}`);
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Zona efectiva: la del negocio o, si falta, la del navegador. */
export function resolveTimeZone(timeZone: string): string {
  return timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

/** Fecha "de pared" del negocio para un instante dado. */
export function zoned(now: Date, timeZone: string): TZDate {
  return new TZDate(now.getTime(), timeZone);
}

export function dateKey(now: Date, timeZone: string): string {
  const z = zoned(now, timeZone);
  return `${z.getFullYear()}-${pad(z.getMonth() + 1)}-${pad(z.getDate())}`;
}

export function formatTime(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
  }).format(date);
}

export function formatHHmm(value: string): string {
  const minutes = parseHHmm(value);
  const d = new Date(Date.UTC(2000, 0, 1, Math.floor(minutes / 60), minutes % 60));
  return formatTime(d, "UTC");
}

export function formatLongDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  }).format(now);
}

function dayHours(hours: WeeklyHours, weekday: number): DayHours | null {
  return hours[weekday as keyof WeeklyHours] ?? null;
}

function findNextOpenDay(hours: WeeklyHours, weekday: number): DayAgenda["next"] {
  for (let ahead = 1; ahead <= 7; ahead++) {
    const wd = (weekday + ahead) % 7;
    const h = dayHours(hours, wd);
    if (h) return { weekday: wd, hours: h, daysAhead: ahead };
  }
  return null;
}

/** Turnos de HOY en la zona del negocio. Las horas pasadas (o dentro del margen) quedan desactivadas. */
export function getTodayAgenda(now: Date, config: ScheduleConfig): DayAgenda {
  const z = zoned(now, config.timeZone);
  const weekday = z.getDay();
  const key = dateKey(now, config.timeZone);
  const today = dayHours(config.hours, weekday);
  const next = findNextOpenDay(config.hours, weekday);

  if (!today) return { dateKey: key, weekday, status: "day-off", slots: [], next };

  const openMin = parseHHmm(today.open);
  const closeMin = parseHHmm(today.close);
  const nowMin = z.getHours() * 60 + z.getMinutes() + z.getSeconds() / 60;
  const earliest = nowMin + config.leadMinutes;

  const slots: Slot[] = [];
  for (let m = openMin; m + config.slotMinutes <= closeMin; m += config.slotMinutes) {
    const start = new TZDate(
      z.getFullYear(),
      z.getMonth(),
      z.getDate(),
      Math.floor(m / 60),
      m % 60,
      config.timeZone,
    );
    slots.push({
      key: `${pad(Math.floor(m / 60))}:${pad(m % 60)}`,
      label: formatTime(start, config.timeZone),
      start: new Date(start.getTime()),
      disabled: m < earliest,
    });
  }

  const anyAvailable = slots.some((s) => !s.disabled);
  const status: DayStatus = !anyAvailable ? "closed-for-today" : nowMin < openMin ? "before-open" : "open";
  return { dateKey: key, weekday, status, slots, next };
}

/** ¿Está abierto en este momento? */
export function isOpenNow(now: Date, config: Pick<ScheduleConfig, "hours" | "timeZone">): boolean {
  const z = zoned(now, config.timeZone);
  const today = dayHours(config.hours, z.getDay());
  if (!today) return false;
  const nowMin = z.getHours() * 60 + z.getMinutes();
  return nowMin >= parseHHmm(today.open) && nowMin < parseHHmm(today.close);
}

/** Milisegundos hasta la próxima medianoche en la zona del negocio (mínimo 1 s). */
export function msUntilMidnight(now: Date, timeZone: string): number {
  const z = zoned(now, timeZone);
  const midnight = new TZDate(z.getFullYear(), z.getMonth(), z.getDate() + 1, 0, 0, 0, timeZone);
  return Math.max(1000, midnight.getTime() - now.getTime());
}
