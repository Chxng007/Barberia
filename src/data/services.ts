export interface Service {
  id: string;
  name: string;
  description: string;
  /** Precio en pesos. `null` = sin confirmar → "Consultar por WhatsApp". */
  price: number | null;
  /** Duración en minutos. `null` = sin confirmar. */
  minutes: number | null;
}

/**
 * TODO: confirmar la lista de servicios, sus precios y duraciones.
 * Los nombres siguen el ejemplo del encargo; descripciones, precios y duraciones quedan sin confirmar.
 */
export const services: Service[] = [
  { id: "corte", name: "Corte", description: "", price: null, minutes: null },
  { id: "barba", name: "Barba", description: "", price: null, minutes: null },
  { id: "corte-barba", name: "Corte + barba", description: "", price: null, minutes: null },
];

export const currency = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function priceLabel(service: Service): string {
  return service.price === null ? "Consultar por WhatsApp" : currency.format(service.price);
}
