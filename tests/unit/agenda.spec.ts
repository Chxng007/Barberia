import { expect, test } from "@playwright/test";
import {
  addDays,
  cellsFor,
  expiresAt,
  normalizePhone,
  queueOf,
  timesFor,
  turnoState,
  upcomingDays,
  type AgendaConfig,
  type Booking,
} from "../../src/lib/agenda";

const config: AgendaConfig = {
  timeZone: "America/Bogota",
  stepMinutes: 20,
  leadMinutes: 30,
  daysAhead: 14,
  closedDates: ["2026-12-08"],
  hours: {
    0: null,
    1: { open: "09:00", close: "20:00" },
    2: { open: "09:00", close: "20:00" },
    3: { open: "09:00", close: "20:00" },
    4: { open: "09:00", close: "20:00" },
    5: { open: "09:00", close: "20:00" },
    6: { open: "09:00", close: "20:00" },
  },
};
// Miércoles 2 de diciembre de 2026, 10:15 a. m. en Cartagena
const now = new Date("2026-12-02T10:15:00-05:00");

test.describe("agenda", () => {
  test("ofrece 14 días con domingos y días cerrados apagados", () => {
    const days = upcomingDays(now, config);
    expect(days).toHaveLength(14);
    expect(days[0]).toMatchObject({ key: "2026-12-02", isToday: true, open: true });
    expect(days.find((d) => d.key === "2026-12-06")?.open).toBe(false); // domingo
    expect(days.find((d) => d.key === "2026-12-08")?.open).toBe(false); // cerrado puntual
  });

  test("hoy respeta el margen y el servicio debe caber antes del cierre", () => {
    const t = timesFor("2026-12-02", 40, now, config, new Set());
    expect(t.find((x) => x.time === "10:40")?.available).toBe(false); // 10:15 + 30 min = 10:45
    expect(t.find((x) => x.time === "11:00")?.available).toBe(true);
    expect(t.at(-1)?.time).toBe("19:20"); // 19:20 + 40 = 20:00
  });

  test("una cita ocupa sus celdas y bloquea las horas que se cruzan", () => {
    expect(cellsFor("15:00", 60, 20)).toEqual(["15:00", "15:20", "15:40"]);
    const taken = new Set(cellsFor("15:00", 60, 20));
    const t = timesFor("2026-12-03", 40, now, config, taken);
    expect(t.find((x) => x.time === "14:20")?.available).toBe(true); // termina justo a las 15:00
    expect(t.find((x) => x.time === "14:40")?.available).toBe(false); // se cruza con 15:00
    expect(t.find((x) => x.time === "16:00")?.available).toBe(true);
  });

  test("no se puede reservar fuera del rango", () => {
    expect(timesFor(addDays("2026-12-02", 14), 40, now, config, new Set())).toEqual([]);
    expect(timesFor("2026-12-01", 40, now, config, new Set())).toEqual([]);
  });

  test("normaliza celulares colombianos", () => {
    expect(normalizePhone("+57 304 436 2476")).toBe("3044362476");
    expect(normalizePhone("304-436-2476")).toBe("3044362476");
    expect(normalizePhone("6051234567")).toBeNull();
  });

  test("fila del día: cuenta los turnos antes del tuyo y avanza al completar", () => {
    const tz = "America/Bogota";
    const b = (id: string, time: string, status: Booking["status"] = "confirmada"): Booking => ({
      id,
      code: id.toUpperCase().padEnd(5, "X"),
      date: "2026-12-02",
      time,
      minutes: 40,
      serviceId: "corte-adulto",
      serviceName: "Corte adulto",
      price: 20000,
      name: "Cliente " + id,
      phone: "3000000000",
      note: "",
      status,
      cells: [],
      createdAt: "",
      source: "web",
    });
    const day = [b("c", "11:20"), b("a", "10:00"), b("b", "10:40"), b("x", "10:20", "cancelada")];
    expect(queueOf(day, now, tz).map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(turnoState(day[0]!, day, now, tz)).toEqual({ kind: "en-fila", ahead: 2 });
    day[1] = { ...day[1]!, status: "completada" };
    expect(turnoState(day[0]!, day, now, tz)).toEqual({ kind: "en-fila", ahead: 1 });
    expect(turnoState(day[1]!, day, now, tz)).toEqual({ kind: "atendida" });
    // Una cita sin marcar que terminó hace más de una hora ya no frena la fila.
    const later = new Date("2026-12-02T12:30:00-05:00");
    expect(turnoState(day[0]!, day, later, tz)).toEqual({ kind: "en-fila", ahead: 0 });
    expect(turnoState({ ...day[0]!, date: "2026-12-03" }, day, now, tz)).toEqual({ kind: "otro-dia" });
  });

  test("lo de un día se borra 30 días después", () => {
    const at = expiresAt("2026-12-02", "America/Bogota");
    expect(new Date(at * 1000).toISOString()).toBe("2027-01-02T05:00:00.000Z");
  });
});
