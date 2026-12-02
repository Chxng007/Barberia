export type ServiceIcon = "corte" | "nino" | "corte-barba" | "cerquillo" | "cejas" | "barba" | "color";

export interface Service {
  id: string;
  name: string;
  description: string;
  /** Precio en pesos colombianos. `null` = se cotiza en la barbería según el trabajo. */
  price: number | null;
  /** Duración en minutos (múltiplo del intervalo de la agenda). Ocupa ese tiempo en la agenda. */
  minutes: number;
  icon: ServiceIcon;
  /** Se muestra destacado (el más pedido). */
  featured?: boolean;
}

/**
 * Lista de precios del afiche de la barbería (referencias/fotos/lista-precios-salmo.jpg).
 * TODO: confirmar con el barbero las duraciones de cada servicio.
 */
export const services: Service[] = [
  {
    id: "corte-adulto",
    name: "Corte adulto",
    description: "Fade, taper, clásico o el que traigas en la foto. Lavado y perfilado incluidos.",
    price: 20000,
    minutes: 40,
    icon: "corte",
    featured: true,
  },
  {
    id: "corte-barba",
    name: "Corte + barba",
    description: "El combo completo: corte a tu gusto y barba perfilada con navaja.",
    price: 27000,
    minutes: 60,
    icon: "corte-barba",
    featured: true,
  },
  {
    id: "corte-nino",
    name: "Corte niño",
    description: "Con paciencia y buena música, para que los pelaos salgan contentos.",
    price: 17000,
    minutes: 40,
    icon: "nino",
  },
  {
    id: "barba",
    name: "Barba",
    description: "Perfilado, rebajado y línea marcada con navaja.",
    price: 12000,
    minutes: 20,
    icon: "barba",
  },
  {
    id: "cerquillo",
    name: "Cerquillo",
    description: "Repaso de contornos y línea para mantener el corte fresco.",
    price: 8000,
    minutes: 20,
    icon: "cerquillo",
  },
  {
    id: "cejas",
    name: "Cejas",
    description: "Limpieza y diseño de cejas.",
    price: 6000,
    minutes: 20,
    icon: "cejas",
  },
  {
    id: "colorimetria",
    name: "Colorimetría",
    description: "Decoloración de todo tipo y tinte en todo el cabello, en todos los colores.",
    price: null,
    minutes: 120,
    icon: "color",
  },
];

export const currency = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

/** "$20.000" o "Según el trabajo". */
export function priceLabel(service: Pick<Service, "price">): string {
  return service.price === null ? "Según el trabajo" : currency.format(service.price);
}

/** "$20 mil" como en el afiche. */
export function priceShort(service: Pick<Service, "price">): string {
  return service.price === null ? "Cotizar" : `$${service.price / 1000} mil`;
}

export function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function findService(id: string | null | undefined): Service | undefined {
  return services.find((s) => s.id === id);
}
