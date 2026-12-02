import { findByCode, isCode } from "@/lib/turno";
import { parseSubscription, pushEnabled } from "@/lib/push";
import { getStore } from "@/lib/store";
import { apiError, noStore } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Guarda la suscripción Web Push del cliente para avisarle cuando falte 1 turno. */
export async function POST(req: Request, { params }: { params: Promise<{ codigo: string }> }) {
  const code = (await params).codigo.toUpperCase();
  if (!isCode(code)) return Response.json({ error: "Código inválido" }, { status: 400, headers: noStore });
  if (!pushEnabled())
    return Response.json({ error: "Los avisos no están activos." }, { status: 503, headers: noStore });
  let sub: string | null = null;
  try {
    sub = parseSubscription(((await req.json()) as { subscription?: unknown }).subscription);
  } catch {
    /* cuerpo inválido */
  }
  if (!sub) return Response.json({ error: "Suscripción inválida" }, { status: 400, headers: noStore });
  try {
    const found = await findByCode(code);
    if (!found || found.booking.status !== "confirmada")
      return Response.json({ error: "No encontramos esa cita." }, { status: 404, headers: noStore });
    await getStore().savePush(found.booking, sub);
    return Response.json({ ok: true }, { headers: noStore });
  } catch (e) {
    return apiError(e);
  }
}
