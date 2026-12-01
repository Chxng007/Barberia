import { expect, test } from "@playwright/test";
import {
  dateKey,
  getTodayAgenda,
  isOpenNow,
  msUntilMidnight,
  type ScheduleConfig,
} from "../../src/lib/schedule";
import { bookingText, whatsappUrl } from "../../src/lib/whatsapp";

const config: ScheduleConfig = {
  timeZone: "America/Bogota", // UTC−5, sin horario de verano
  slotMinutes: 40,
  leadMinutes: 30,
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

// Miércoles 2 de diciembre de 2026
const at = (hhmm: string, day = "2026-12-02") => new Date(`${day}T${hhmm}:00-05:00`);

test.describe("schedule", () => {
  test("genera los turnos del día con la duración configurada", () => {
    const agenda = getTodayAgenda(at("07:00"), config);
    expect(agenda.status).toBe("before-open");
    // 09:00 … 19:00 cada 40 min → 16 turnos (19:40 ya no cabe antes de las 20:00)
    expect(agenda.slots).toHaveLength(16);
    expect(agenda.slots[0]?.key).toBe("09:00");
    expect(agenda.slots.at(-1)?.key).toBe("19:00");
    expect(agenda.slots.every((s) => !s.disabled)).toBe(true);
  });

  test("desactiva horas pasadas y las que están dentro del margen", () => {
    const agenda = getTodayAgenda(at("10:15"), config);
    expect(agenda.status).toBe("open");
    const byKey = Object.fromEntries(agenda.slots.map((s) => [s.key, s.disabled]));
    expect(byKey["09:00"]).toBe(true);
    expect(byKey["09:40"]).toBe(true);
    expect(byKey["10:20"]).toBe(true); // empieza en 5 min < margen de 30
    expect(byKey["11:00"]).toBe(false);
  });

  test("después del último turno: 'Hoy ya cerramos' y horario de mañana", () => {
    const agenda = getTodayAgenda(at("19:30"), config);
    expect(agenda.status).toBe("closed-for-today");
    expect(agenda.next).toMatchObject({ weekday: 4, daysAhead: 1 });
  });

  test("día de descanso: domingo apunta al lunes", () => {
    const agenda = getTodayAgenda(at("12:00", "2026-12-06"), config);
    expect(agenda.status).toBe("day-off");
    expect(agenda.slots).toHaveLength(0);
    expect(agenda.next).toMatchObject({ weekday: 1, daysAhead: 1 });
  });

  test("usa la zona horaria del negocio, no la del equipo", () => {
    // 03:30 UTC del jueves = 22:30 del miércoles en Bogotá
    const instant = new Date("2026-12-03T03:30:00Z");
    expect(dateKey(instant, config.timeZone)).toBe("2026-12-02");
    expect(getTodayAgenda(instant, config).weekday).toBe(3);
    expect(dateKey(instant, "Asia/Tokyo")).toBe("2026-12-03");
  });

  test("medianoche: calcula el tiempo restante y el día siguiente se reinicia", () => {
    const before = at("23:59");
    expect(msUntilMidnight(before, config.timeZone)).toBe(60_000);
    const after = new Date(before.getTime() + 60_000);
    const agenda = getTodayAgenda(after, config);
    expect(agenda.dateKey).toBe("2026-12-03");
    expect(agenda.slots.every((s) => !s.disabled)).toBe(true);
  });

  test("abierto ahora", () => {
    expect(isOpenNow(at("08:59"), config)).toBe(false);
    expect(isOpenNow(at("09:00"), config)).toBe(true);
    expect(isOpenNow(at("19:59"), config)).toBe(true);
    expect(isOpenNow(at("20:00"), config)).toBe(false);
  });
});

test.describe("whatsapp", () => {
  test("arma el enlace con número y texto codificado", () => {
    const url = whatsappUrl("+57 300 123 4567", "Hola & chao");
    expect(url).toBe("https://wa.me/573001234567?text=Hola%20%26%20chao");
  });
  test("sin número usa wa.me/?text=", () => {
    expect(whatsappUrl("", "Hola")).toBe("https://wa.me/?text=Hola");
  });
  test("mensaje de turno", () => {
    const text = bookingText({
      businessName: "JB",
      service: "Corte",
      date: "miércoles, 2 de diciembre",
      time: "4:40 p. m.",
      name: "Ana",
    });
    expect(text).toContain("Servicio: Corte");
    expect(text).toContain("Hora: 4:40 p. m.");
    expect(text).toContain("Nombre: Ana");
    expect(text).not.toContain("Nota");
  });
});
