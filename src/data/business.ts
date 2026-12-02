import type { WeeklyHours } from "@/lib/schedule";

/** Zona horaria del negocio (Cartagena de Indias, Colombia: UTC−5 todo el año). */
export const TIME_ZONE = "America/Bogota";

export interface Business {
  /** Nombre comercial (leído del letrero de la barbería). */
  name: string;
  /** Marca/apodo del barbero tal como aparece en el letrero. */
  brand: string;
  /** Nombre del barbero que se muestra en la sección "El barbero". */
  barberName: string;
  /** Historia del barbero. Párrafos. */
  barberStory: string[];
  /** Lo que más pide la gente (chips bajo la historia). */
  specialties: string[];
  /** WhatsApp con indicativo, sin "+" ni espacios. Solo para consultas: las citas se agendan en la página. */
  whatsapp: string;
  address: string;
  neighborhood: string;
  city: string;
  timeZone: string;
  /**
   * Horario por defecto (0 = domingo, `null` = cerrado). El barbero lo cambia desde su panel
   * (/barbero/<ADMIN_KEY>); este valor solo se usa mientras no haya guardado uno.
   */
  hours: WeeklyHours;
  instagram: string;
  tiktok: string;
  /** URL de Google Maps (opcional; si está vacía se arma con la dirección). */
  mapsUrl: string;
}

export const business: Business = {
  name: "JB Barber Shop",
  brand: "Jhanky Barber",
  barberName: "Jhanky Barber",
  barberStory: [
    "Para Jhanky, motilar nunca fue solo pasar la máquina. Desde la primera vez que tuvo una en la mano entendió que un corte no termina cuando se apaga la máquina, sino cuando el cliente se mira al espejo, se pasa la mano por la cabeza y sonríe.",
    "Por eso cada turno empieza con una conversación: cómo te gusta, qué te incomoda, para dónde vas después. Luego vienen el degradado bien difuminado, la línea limpia y la barba en su punto. Y al final, la pregunta de siempre: «¿Cómo te sientes?». Si la respuesta no es «brutal», se sigue trabajando.",
    "En JB Barber Shop no se atiende con afán. Aquí la música suena, la silla es tuya el tiempo que haga falta y la idea es que salgas renovado… y que vuelvas porque te sentiste en casa.",
  ],
  specialties: ["Fade y degradados", "Perfilado de barba", "Diseños y líneas", "Colorimetría", "Cortes para niños"],
  whatsapp: "573044362476",
  address: "Olaya Herrera #53-81",
  neighborhood: "Villa Olímpica",
  city: "Cartagena de Indias, Bolívar",
  timeZone: TIME_ZONE,
  // TODO: confirmar con el barbero; también se puede cambiar desde el panel sin tocar el código.
  hours: {
    0: null,
    1: { open: "09:00", close: "20:00" },
    2: { open: "09:00", close: "20:00" },
    3: { open: "09:00", close: "20:00" },
    4: { open: "09:00", close: "20:00" },
    5: { open: "09:00", close: "20:00" },
    6: { open: "09:00", close: "20:00" },
  },
  instagram: "", // TODO: usuario de Instagram (sin @)
  tiktok: "", // TODO: usuario de TikTok (sin @)
  mapsUrl: "",
};

/** Dominio público: NEXT_PUBLIC_SITE_URL, o el dominio de producción que Vercel entrega al compilar. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");
