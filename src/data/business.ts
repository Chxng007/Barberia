import type { WeeklyHours } from "@/lib/schedule";

/**
 * Datos del negocio. Todo lo que está vacío es `TODO:` y debe completarlo el dueño.
 * Nada de esto se inventa: lo que no se ha confirmado se deja vacío y la página muestra un texto neutro.
 */
export interface Business {
  /** Nombre comercial (leído del letrero de la barbería). */
  name: string;
  /** Marca/apodo del barbero tal como aparece en el letrero. */
  brand: string;
  /** Nombre real del barbero. */
  barberName: string;
  /** Historia del barbero (años, estilo, de dónde viene). Párrafos. */
  barberStory: string[];
  /** Especialidades confirmadas. */
  specialties: string[];
  /** WhatsApp con indicativo, sin "+" ni espacios (ej. 573001234567). */
  whatsapp: string;
  address: string;
  city: string;
  /** Zona horaria IANA (ej. America/Bogota). Vacía → se usa la del visitante. */
  timeZone: string;
  /** Horario por día (0 = domingo). `null` = cerrado. Vacío = horario sin publicar. */
  hours: WeeklyHours | null;
  /** Duración de cada turno en minutos. */
  slotMinutes: number | null;
  /** Margen mínimo antes de un turno, en minutos. */
  leadMinutes: number;
  instagram: string;
  tiktok: string;
  /** URL de Google Maps (opcional; si está vacía se arma con la dirección). */
  mapsUrl: string;
}

export const business: Business = {
  name: "JB Barber Shop",
  brand: "Jhanky Barber",
  barberName: "", // TODO: nombre del barbero
  barberStory: [], // TODO: historia del barbero (años de experiencia, estilo, de dónde viene)
  specialties: [], // TODO: especialidades confirmadas (ej. "Fade", "Barba")
  // TODO: WhatsApp. En una foto de la pared parece leerse "304 436 2476", pero no está confirmado.
  whatsapp: "",
  address: "", // TODO: dirección
  city: "", // TODO: ciudad
  timeZone: "", // TODO: zona horaria, ej. "America/Bogota"
  hours: null, // TODO: horario, ej. { 0: null, 1: { open: "09:00", close: "20:00" }, … }
  slotMinutes: null, // TODO: duración del turno en minutos, ej. 40
  leadMinutes: 30,
  instagram: "", // TODO: usuario de Instagram (sin @)
  tiktok: "", // TODO: usuario de TikTok (sin @)
  mapsUrl: "",
};

/**
 * Horario de demostración, SOLO para pruebas y vista previa (NEXT_PUBLIC_DEMO_SCHEDULE=1).
 * Nunca se usa en producción si esa variable no está definida, y la página lo avisa.
 */
const demoSchedule: Pick<Business, "hours" | "slotMinutes" | "timeZone"> = {
  timeZone: "America/Bogota",
  slotMinutes: 40,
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

export const isDemoSchedule = process.env.NEXT_PUBLIC_DEMO_SCHEDULE === "1" && business.hours === null;

/** Configuración efectiva de la agenda (la real o, en modo demo, la de demostración). */
export const scheduleSource: Pick<Business, "hours" | "slotMinutes" | "timeZone" | "leadMinutes"> =
  isDemoSchedule ? { ...demoSchedule, leadMinutes: business.leadMinutes } : business;

/** Dominio público: NEXT_PUBLIC_SITE_URL, o el dominio de producción que Vercel entrega al compilar. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");
