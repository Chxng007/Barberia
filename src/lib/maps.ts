import { business } from "@/data/business";

export const fullAddress = [business.address, business.city].filter(Boolean).join(", ");

/** Enlace "Cómo llegar" (Google Maps). Vacío si no hay dirección. */
export function directionsUrl(): string {
  if (business.mapsUrl) return business.mapsUrl;
  if (!fullAddress) return "";
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress)}`;
}

/** Mapa embebido sin API key. Vacío si no hay dirección. */
export function mapEmbedUrl(): string {
  if (!fullAddress) return "";
  return `https://www.google.com/maps?q=${encodeURIComponent(fullAddress)}&output=embed`;
}
