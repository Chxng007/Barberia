import { getStore } from "@/lib/store";
import { apiError, noStore } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Configuración pública de la agenda (horario, intervalo, días para reservar). */
export async function GET() {
  try {
    const config = await getStore().getConfig();
    return Response.json({ config }, { headers: noStore });
  } catch (e) {
    return apiError(e);
  }
}
