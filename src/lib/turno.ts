/** "Mi turno": buscar una cita por su código y armar lo que ve el cliente. Solo servidor. */
import { addDays, turnoState, type Booking, type TurnoState } from "./agenda";
import { dateKey } from "./schedule";
import { getStore } from "./store";

export const isCode = (v: unknown): v is string => typeof v === "string" && /^[A-Z0-9]{5}$/.test(v);

/** Busca la cita desde ayer hasta el último día reservable. */
export async function findByCode(code: string): Promise<{ booking: Booking; day: Booking[] } | null> {
  const store = getStore();
  const config = await store.getConfig();
  const today = dateKey(new Date(), config.timeZone);
  const days = Array.from({ length: config.daysAhead + 1 }, (_, i) => addDays(today, i - 1));
  const all = await store.listDays(days);
  for (const d of days) {
    const booking = all[d]?.find((b) => b.code === code && b.serviceId !== "bloqueo");
    if (booking) return { booking, day: all[d] ?? [] };
  }
  return null;
}

/** Lo que se muestra en /turno/<código>: sin celular ni datos de otros clientes. */
export interface TurnoView {
  code: string;
  date: string;
  time: string;
  minutes: number;
  serviceName: string;
  firstName: string;
  state: TurnoState;
  timeZone: string;
}

export async function turnoView(code: string): Promise<TurnoView | null> {
  const found = await findByCode(code);
  if (!found) return null;
  const { booking: b, day } = found;
  const { timeZone } = await getStore().getConfig();
  return {
    code: b.code,
    date: b.date,
    time: b.time,
    minutes: b.minutes,
    serviceName: b.serviceName,
    firstName: b.name.split(" ")[0] ?? "",
    state: turnoState(b, day, new Date(), timeZone),
    timeZone,
  };
}
