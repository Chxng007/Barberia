import type { NextConfig } from "next";

const longCache = [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }];

const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75],
  },
  async headers() {
    return [
      // Cabeceras de seguridad para todo el sitio.
      { source: "/:path*", headers: security },
      // El service worker de los avisos de turno nunca se guarda en caché (así se actualiza al desplegar).
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      ...[
        "/modelos/:path*",
        "/sala/:path*",
        "/cortes/:path*",
        "/marca/:path*",
        "/barbero/:path*",
        "/og.jpg",
      ].map((source) => ({ source, headers: longCache })),
    ];
  },
};

export default nextConfig;
