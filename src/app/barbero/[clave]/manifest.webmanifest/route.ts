import { isAdminKey } from "@/lib/admin";

export const dynamic = "force-dynamic";

/**
 * Manifiesto propio del panel: al "Agregar a pantalla de inicio", el ícono abre el panel
 * (no el inicio del sitio) y el barbero no tiene que volver a escribir la clave.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ clave: string }> }) {
  const clave = decodeURIComponent((await params).clave);
  if (!isAdminKey(clave)) return new Response("Not found", { status: 404 });
  const base = `/barbero/${encodeURIComponent(clave)}`;
  return Response.json(
    {
      id: base,
      name: "Panel JB Barber",
      short_name: "Panel JB",
      description: "Citas y horario de JB Barber Shop",
      start_url: base,
      scope: `${base}`,
      display: "standalone",
      background_color: "#0e0e0e",
      theme_color: "#0e0e0e",
      lang: "es",
      icons: [
        { src: "/marca/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/marca/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    {
      headers: {
        "Content-Type": "application/manifest+json",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
