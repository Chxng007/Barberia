import { configError, type AgendaConfig } from "@/lib/agenda";
import { isAdminRequest, unauthorized } from "@/lib/admin";
import { DEFAULT_CONFIG, getStore } from "@/lib/store";
import { apiError } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Guarda horario, intervalo, margen, días para reservar y días cerrados. */
export async function PUT(req: Request) {
  if (!isAdminRequest(req)) return unauthorized();
  try {
    const body = (await req.json()) as Partial<AgendaConfig>;
    const config: AgendaConfig = {
      timeZone: DEFAULT_CONFIG.timeZone,
      hours: body.hours ?? DEFAULT_CONFIG.hours,
      stepMinutes: Number(body.stepMinutes),
      leadMinutes: Number(body.leadMinutes),
      daysAhead: Number(body.daysAhead),
      closedDates: [...new Set(body.closedDates ?? [])].sort(),
    };
    const error = configError(config);
    if (error) return Response.json({ error }, { status: 400 });
    await getStore().setConfig(config);
    return Response.json({ config });
  } catch (e) {
    return apiError(e);
  }
}
