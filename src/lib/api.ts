import { StoreUnavailableError } from "./store";

/** Respuesta de error uniforme; si falta la base de datos, 503 con un mensaje claro. */
export function apiError(e: unknown): Response {
  if (e instanceof StoreUnavailableError)
    return Response.json({ error: "La agenda en línea no está disponible en este momento.", offline: true }, { status: 503 });
  console.error(e);
  return Response.json({ error: "Algo salió mal. Intenta de nuevo." }, { status: 500 });
}

export const noStore = { "Cache-Control": "no-store" };
