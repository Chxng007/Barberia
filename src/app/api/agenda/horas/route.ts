import type { NextRequest } from "next/server";
import { findService } from "@/data/services";
import { isDateKey, timesFor } from "@/lib/agenda";
import { getStore } from "@/lib/store";
import { apiError, noStore } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Horas disponibles de un día para un servicio: /api/agenda/horas?fecha=2026-12-02&servicio=corte-adulto */
export async function GET(req: NextRequest) {
  const fecha = req.nextUrl.searchParams.get("fecha");
  const service = findService(req.nextUrl.searchParams.get("servicio"));
  if (!isDateKey(fecha) || !service) return Response.json({ error: "Datos inválidos" }, { status: 400 });
  try {
    const store = getStore();
    const [config, taken] = await Promise.all([store.getConfig(), store.takenCells(fecha)]);
    const horas = timesFor(fecha, service.minutes, new Date(), config, taken);
    return Response.json({ fecha, horas }, { headers: noStore });
  } catch (e) {
    return apiError(e);
  }
}
