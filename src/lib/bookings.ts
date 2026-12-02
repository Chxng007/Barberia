/** Crear citas (cliente desde la web o barbero desde el panel). Solo servidor. */
import { randomInt, randomUUID } from "node:crypto";
import { findService } from "@/data/services";
import { ACTIVE, addDays, cellsFor, isDateKey, isHHmm, normalizePhone, timesFor, type Booking } from "./agenda";
import { dateKey } from "./schedule";
import { getStore } from "./store";

export interface BookingInput {
  serviceId?: unknown;
  date?: unknown;
  time?: unknown;
  name?: unknown;
  phone?: unknown;
  note?: unknown;
  /** Solo panel: minutos a bloquear (sin cliente). */
  blockMinutes?: unknown;
}

export type CreateResult = { ok: true; booking: Booking } | { ok: false; status: number; error: string };

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = () => Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Máximo de citas activas a futuro por celular (evita que una persona llene la agenda). */
const MAX_PER_PHONE = 2;

export async function createBooking(input: BookingInput, source: Booking["source"]): Promise<CreateResult> {
  const store = getStore();
  const config = await store.getConfig();
  const { date, time } = input;
  if (!isDateKey(date) || !isHHmm(time)) return { ok: false, status: 400, error: "Fecha u hora inválida." };

  const isBlock = source === "barbero" && typeof input.blockMinutes === "number";
  const service = isBlock ? null : findService(typeof input.serviceId === "string" ? input.serviceId : "");
  if (!isBlock && !service) return { ok: false, status: 400, error: "Elige un servicio." };
  const minutes = isBlock ? Math.max(config.stepMinutes, Math.min(12 * 60, Number(input.blockMinutes))) : service!.minutes;

  const name = text(input.name, 60);
  const note = text(input.note, 240);
  let phone = "";
  if (!isBlock) {
    if (name.length < 2) return { ok: false, status: 400, error: "Escribe tu nombre." };
    const p = normalizePhone(typeof input.phone === "string" ? input.phone : "");
    if (!p && source === "web") return { ok: false, status: 400, error: "Escribe un celular válido (10 dígitos)." };
    phone = p ?? text(input.phone, 20);
  }

  const taken = await store.takenCells(date);
  if (source === "web") {
    const option = timesFor(date, minutes, new Date(), config, taken).find((t) => t.time === time);
    if (!option?.available) return { ok: false, status: 409, error: "Esa hora ya no está disponible. Elige otra." };
    const today = dateKey(new Date(), config.timeZone);
    const days = Array.from({ length: config.daysAhead }, (_, i) => addDays(today, i));
    const all = Object.values(await store.listDays(days)).flat();
    const mine = all.filter((b) => b.phone === phone && ACTIVE.includes(b.status) && b.status !== "completada");
    if (mine.length >= MAX_PER_PHONE)
      return { ok: false, status: 429, error: "Ya tienes citas agendadas con este celular. Si necesitas cambiarlas, escríbenos." };
  }

  const booking: Booking = {
    id: randomUUID(),
    code: code(),
    date,
    time,
    minutes,
    serviceId: service?.id ?? "bloqueo",
    serviceName: service?.name ?? (note || "Horario bloqueado"),
    price: service?.price ?? null,
    name: isBlock ? "" : name,
    phone,
    note,
    status: isBlock ? "bloqueo" : "confirmada",
    cells: cellsFor(time, minutes, config.stepMinutes),
    createdAt: new Date().toISOString(),
    source,
  };
  const saved = await store.create(booking);
  if (!saved) return { ok: false, status: 409, error: "Esa hora ya se ocupó. Elige otra." };
  return { ok: true, booking };
}
