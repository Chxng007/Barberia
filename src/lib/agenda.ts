/**
 * Agenda de varios días: funciones puras usadas por el servidor (validar y reservar) y por el
 * navegador (pintar días y horas). Todas reciben `now` para poder probarlas con un reloj simulado.
 */
import { TZDate } from "@date-fns/tz";
import { formatTime, parseHHmm, zoned, dateKey, type DayHours, type WeeklyHours } from "./schedule";

export interface AgendaConfig {
  timeZone: string;
  hours: WeeklyHours;
  /** Intervalo de la agenda en minutos (las horas se ofrecen cada `stepMinutes`). */
  stepMinutes: number;
  /** Margen mínimo entre ahora y el inicio de una cita. */
  leadMinutes: number;
  /** Cuántos días hacia adelante se puede reservar (hoy incluido). */
  daysAhead: number;
  /** Días puntuales sin atención ("yyyy-MM-dd"): festivos, viajes… */
  closedDates: string[];
}

export type BookingStatus = "confirmada" | "completada" | "no-asistio" | "cancelada" | "bloqueo";

export interface Booking {
  id: string;
  /** Código corto que ve el cliente. */
  code: string;
  date: string;
  /** "HH:mm" de inicio. */
  time: string;
  minutes: number;
  serviceId: string;
  serviceName: string;
  price: number | null;
  name: string;
  phone: string;
  note: string;
  status: BookingStatus;
  /** Celdas "HH:mm" que ocupa en la agenda. */
  cells: string[];
  createdAt: string;
  source: "web" | "barbero";
  /** Avisos de turno ya enviados al cliente (para no repetirlos). */
  avisos?: { uno?: boolean; ya?: boolean };
}

/** Estados que ocupan la silla (los demás liberan las celdas). */
export const ACTIVE: BookingStatus[] = ["confirmada", "completada", "no-asistio", "bloqueo"];

export interface TimeOption {
  time: string;
  label: string;
  available: boolean;
}

export interface DayOption {
  key: string;
  weekday: number;
  hours: DayHours | null;
  /** Abre ese día (horario y no está en closedDates). */
  open: boolean;
  isToday: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function toHHmm(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** Suma días a una fecha "yyyy-MM-dd" (calendario puro, sin horas). */
export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function weekdayOf(key: string): number {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isDateKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function isHHmm(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function hoursFor(key: string, config: AgendaConfig): DayHours | null {
  if (config.closedDates.includes(key)) return null;
  return config.hours[weekdayOf(key) as keyof WeeklyHours] ?? null;
}

/** Hoy y los días siguientes que se pueden reservar. */
export function upcomingDays(now: Date, config: AgendaConfig): DayOption[] {
  const today = dateKey(now, config.timeZone);
  return Array.from({ length: config.daysAhead }, (_, i) => {
    const key = addDays(today, i);
    const hours = hoursFor(key, config);
    return { key, weekday: weekdayOf(key), hours, open: Boolean(hours), isToday: i === 0 };
  });
}

/** Celdas de la agenda que ocupa una cita que empieza a `time` y dura `minutes`. */
export function cellsFor(time: string, minutes: number, step: number): string[] {
  const start = parseHHmm(time);
  const n = Math.max(1, Math.ceil(minutes / step));
  return Array.from({ length: n }, (_, i) => toHHmm(start + i * step));
}

/** Instante real de una hora "de pared" en la zona del negocio. */
export function instantOf(key: string, time: string, timeZone: string): Date {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  const minutes = parseHHmm(time);
  return new Date(new TZDate(y, m - 1, d, Math.floor(minutes / 60), minutes % 60, timeZone).getTime());
}

/**
 * Horas de inicio posibles para un servicio de `minutes` minutos el día `key`.
 * Una hora está libre si todas sus celdas están libres, cabe antes del cierre y respeta el margen.
 */
export function timesFor(
  key: string,
  minutes: number,
  now: Date,
  config: AgendaConfig,
  taken: Set<string>,
): TimeOption[] {
  const hours = hoursFor(key, config);
  if (!hours) return [];
  const today = dateKey(now, config.timeZone);
  const last = addDays(today, config.daysAhead - 1);
  if (key < today || key > last) return [];
  const open = parseHHmm(hours.open);
  const close = parseHHmm(hours.close);
  const z = zoned(now, config.timeZone);
  const nowMin = key === today ? z.getHours() * 60 + z.getMinutes() + config.leadMinutes : -1;
  const out: TimeOption[] = [];
  for (let m = open; m + minutes <= close; m += config.stepMinutes) {
    const time = toHHmm(m);
    const free = cellsFor(time, minutes, config.stepMinutes).every((c) => !taken.has(c));
    out.push({
      time,
      label: formatTime(instantOf(key, time, config.timeZone), config.timeZone),
      available: free && m >= nowMin,
    });
  }
  return out;
}

export function formatDayLong(key: string, timeZone: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  }).format(instantOf(key, "12:00", timeZone));
}

export function formatDayShort(key: string, timeZone: string) {
  const d = instantOf(key, "12:00", timeZone);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-CO", { ...o, timeZone }).format(d);
  return {
    weekday: f({ weekday: "short" }).replace(".", ""),
    day: f({ day: "numeric" }),
    month: f({ month: "short" }).replace(".", ""),
  };
}

export function timeLabel(key: string, time: string, timeZone: string): string {
  return formatTime(instantOf(key, time, timeZone), timeZone);
}

/** Celular colombiano: 10 dígitos que empiezan por 3 (acepta +57 / 57 delante). */
export function normalizePhone(value: string): string | null {
  let d = value.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("57")) d = d.slice(2);
  return /^3\d{9}$/.test(d) ? d : null;
}

/** Valida una configuración recibida del panel. Devuelve el texto del error o null. */
export function configError(c: AgendaConfig): string | null {
  if (![10, 15, 20, 30].includes(c.stepMinutes)) return "El intervalo debe ser 10, 15, 20 o 30 minutos.";
  if (c.leadMinutes < 0 || c.leadMinutes > 24 * 60) return "El margen no es válido.";
  if (c.daysAhead < 1 || c.daysAhead > 60) return "Los días para reservar deben estar entre 1 y 60.";
  for (let d = 0; d < 7; d++) {
    const h = c.hours[d as keyof WeeklyHours];
    if (!h) continue;
    if (!isHHmm(h.open) || !isHHmm(h.close) || parseHHmm(h.open) >= parseHHmm(h.close))
      return "Revisa las horas de apertura y cierre.";
  }
  if (!c.closedDates.every(isDateKey)) return "Hay una fecha cerrada inválida.";
  return null;
}

/** Días que se guardan las citas después de su fecha; luego la base de datos las borra sola. */
export const RETENTION_DAYS = 30;

/** Segundos Unix en que se borra todo lo de un día (fin del día + RETENTION_DAYS). */
export function expiresAt(key: string, timeZone: string): number {
  return Math.floor(instantOf(addDays(key, RETENTION_DAYS + 1), "00:00", timeZone).getTime() / 1000);
}

/**
 * Una cita sin marcar cuya hora de fin pasó hace más de este margen se da por atendida
 * (si el barbero olvida marcarla, no frena la fila de los demás).
 */
const STALE_MINUTES = 60;

/** Fila del día: citas por atender (confirmadas), en orden de hora. */
export function queueOf(list: Booking[], now: Date, timeZone: string): Booking[] {
  return list
    .filter((b) => b.status === "confirmada" && b.serviceId !== "bloqueo")
    .filter(
      (b) =>
        instantOf(b.date, b.time, timeZone).getTime() + (b.minutes + STALE_MINUTES) * 60_000 > now.getTime(),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
}

export type TurnoState =
  | { kind: "en-fila"; ahead: number }
  | { kind: "otro-dia" }
  | { kind: "atendida" }
  | { kind: "cancelada" }
  | { kind: "pasada" };

/** Cuántos turnos faltan antes del de `b` (solo el día de la cita). */
export function turnoState(b: Booking, list: Booking[], now: Date, timeZone: string): TurnoState {
  if (b.status === "cancelada") return { kind: "cancelada" };
  if (b.status === "completada") return { kind: "atendida" };
  if (b.status !== "confirmada") return { kind: "pasada" };
  const today = dateKey(now, timeZone);
  if (b.date > today) return { kind: "otro-dia" };
  const queue = queueOf(list, now, timeZone);
  const ahead = queue.findIndex((x) => x.id === b.id);
  return ahead < 0 ? { kind: "pasada" } : { kind: "en-fila", ahead };
}
