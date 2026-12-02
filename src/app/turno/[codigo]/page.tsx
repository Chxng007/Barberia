import type { Metadata } from "next";
import { MiTurno } from "@/components/turno/MiTurno";

export const metadata: Metadata = {
  title: "Mi turno",
  robots: { index: false, follow: false },
};

/** Página del cliente: cuántos turnos faltan para el suyo (se actualiza sola). */
export default async function TurnoPage({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  return <MiTurno code={decodeURIComponent(codigo).toUpperCase().slice(0, 5)} />;
}
