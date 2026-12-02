import { business } from "@/data/business";

export const fullAddress = [business.address, business.neighborhood, business.city].filter(Boolean).join(", ");

/** Lo que se busca en Google Maps (con el país para que no se confunda con otra Cartagena). */
const query = `${fullAddress}, Colombia`;

/** Enlace "Cómo llegar" (Google Maps). */
export function directionsUrl(): string {
  if (business.mapsUrl) return business.mapsUrl;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

/** Mapa embebido sin API key. */
export function mapEmbedUrl(): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=17&hl=es&output=embed`;
}
