import { isCode, turnoView } from "@/lib/turno";
import { apiError, noStore } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Estado del turno del cliente (lo consulta /turno/<código> cada pocos segundos). */
export async function GET(_req: Request, { params }: { params: Promise<{ codigo: string }> }) {
  const code = (await params).codigo.toUpperCase();
  if (!isCode(code)) return Response.json({ error: "Código inválido" }, { status: 400, headers: noStore });
  try {
    const view = await turnoView(code);
    if (!view) return Response.json({ error: "No encontramos esa cita." }, { status: 404, headers: noStore });
    return Response.json(view, { headers: noStore });
  } catch (e) {
    return apiError(e);
  }
}
