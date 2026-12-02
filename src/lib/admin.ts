/** Acceso del barbero: la clave secreta va en la URL del panel (/barbero/<ADMIN_KEY>) y en x-admin-key. */
import { timingSafeEqual } from "node:crypto";

export function isAdminKey(value: string | null | undefined): boolean {
  const key = process.env.ADMIN_KEY;
  if (!key || key.length < 16 || !value) return false;
  const a = Buffer.from(value);
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function isAdminRequest(req: Request): boolean {
  return isAdminKey(req.headers.get("x-admin-key"));
}

export const unauthorized = () => Response.json({ error: "No autorizado" }, { status: 401 });
