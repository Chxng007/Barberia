import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAdminKey } from "@/lib/admin";
import { AdminPanel } from "@/components/admin/AdminPanel";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ clave: string }>;
}): Promise<Metadata> {
  const { clave } = await params;
  return {
    title: "Panel del barbero",
    robots: { index: false, follow: false, nocache: true },
    // La clave va en la URL: que no viaje en el Referer al abrir enlaces externos (WhatsApp, Maps…).
    referrer: "no-referrer",
    // Ícono en la pantalla de inicio que abre directo el panel (Android usa el manifiesto; iPhone, esta URL).
    manifest: `/barbero/${clave}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: "Panel JB", statusBarStyle: "black-translucent" },
  };
}

/** Panel privado del barbero. Solo abre con la clave secreta (ADMIN_KEY); si no, 404. */
export default async function BarberPanelPage({ params }: { params: Promise<{ clave: string }> }) {
  const { clave } = await params;
  if (!isAdminKey(decodeURIComponent(clave))) notFound();
  return <AdminPanel adminKey={decodeURIComponent(clave)} />;
}
