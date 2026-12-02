import type { NextRequest } from "next/server";
import { ACTIVE, addDays, isDateKey, type BookingStatus } from "@/lib/agenda";
import { createBooking, type BookingInput } from "@/lib/bookings";
import { isAdminRequest, unauthorized } from "@/lib/admin";
import { getStore } from "@/lib/store";
import { apiError, noStore } from "@/lib/api";
import { notifyQueue } from "@/lib/push";

export const dynamic = "force-dynamic";

/** Citas de un rango de días: ?desde=yyyy-MM-dd&dias=15 */
export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) return unauthorized();
  const desde = req.nextUrl.searchParams.get("desde");
  const dias = Math.min(62, Math.max(1, Number(req.nextUrl.searchParams.get("dias") ?? 15)));
  if (!isDateKey(desde)) return Response.json({ error: "Fecha inválida" }, { status: 400 });
  try {
    const store = getStore();
    const days = Array.from({ length: dias }, (_, i) => addDays(desde, i));
    const citas = await store.listDays(days);
    for (const k of Object.keys(citas)) citas[k]?.sort((a, b) => a.time.localeCompare(b.time));
    return Response.json({ citas, almacenamiento: store.kind }, { headers: noStore });
  } catch (e) {
    return apiError(e);
  }
}

/** El barbero agrega una cita (cliente que llegó o llamó) o bloquea un rato. */
export async function POST(req: Request) {
  if (!isAdminRequest(req)) return unauthorized();
  try {
    const r = await createBooking((await req.json()) as BookingInput, "barbero");
    if (!r.ok) return Response.json({ error: r.error }, { status: r.status });
    return Response.json({ booking: r.booking }, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}

const STATUSES: BookingStatus[] = ["confirmada", "completada", "no-asistio", "cancelada"];

/** Cambia el estado: { fecha, id, estado }. Cancelar libera la hora. */
export async function PATCH(req: Request) {
  if (!isAdminRequest(req)) return unauthorized();
  try {
    const { fecha, id, estado } = (await req.json()) as {
      fecha?: string;
      id?: string;
      estado?: BookingStatus;
    };
    if (!isDateKey(fecha) || !id || !estado || !STATUSES.includes(estado))
      return Response.json({ error: "Datos inválidos" }, { status: 400 });
    const store = getStore();
    const b = await store.get(fecha, id);
    if (!b) return Response.json({ error: "No existe" }, { status: 404 });
    if (b.status === "cancelada" && estado !== "cancelada") {
      // Reactivar: hay que volver a tomar la hora.
      await store.remove(b);
      const ok = await store.create({ ...b, status: estado });
      if (!ok) {
        await store.update(b, false);
        return Response.json({ error: "Esa hora ya la tomó otra persona." }, { status: 409 });
      }
      return Response.json({ ok: true });
    }
    await store.update({ ...b, status: estado }, !ACTIVE.includes(estado));
    // La fila avanzó: avisa a quien ahora va de primero o de segundo.
    await notifyQueue(fecha);
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}

/** Borra la cita o el bloqueo: ?fecha=&id= */
export async function DELETE(req: NextRequest) {
  if (!isAdminRequest(req)) return unauthorized();
  const fecha = req.nextUrl.searchParams.get("fecha");
  const id = req.nextUrl.searchParams.get("id");
  if (!isDateKey(fecha) || !id) return Response.json({ error: "Datos inválidos" }, { status: 400 });
  try {
    const store = getStore();
    const b = await store.get(fecha, id);
    if (b) await store.remove(b);
    await notifyQueue(fecha);
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
