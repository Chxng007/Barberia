import { createBooking, type BookingInput } from "@/lib/bookings";
import { apiError, noStore } from "@/lib/api";

export const dynamic = "force-dynamic";

/** El cliente agenda su cita desde la página. */
export async function POST(req: Request) {
  let body: BookingInput & { empresa?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "Datos inválidos" }, { status: 400 });
  }
  // Campo trampa para bots: las personas no lo ven ni lo llenan.
  if (typeof body.empresa === "string" && body.empresa) return Response.json({ error: "Datos inválidos" }, { status: 400 });
  try {
    const r = await createBooking(body, "web");
    if (!r.ok) return Response.json({ error: r.error }, { status: r.status, headers: noStore });
    const { id, code, date, time, minutes, serviceName, price, name } = r.booking;
    return Response.json({ booking: { id, code, date, time, minutes, serviceName, price, name } }, { status: 201, headers: noStore });
  } catch (e) {
    return apiError(e);
  }
}
