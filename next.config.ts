import type { NextConfig } from "next";

const longCache = [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }];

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
    return ["/modelos/:path*", "/sala/:path*", "/cortes/:path*", "/marca/:path*", "/barbero/:path*", "/og.jpg"].map((source) => ({
      source,
      headers: longCache,
    }));
  },
};

export default nextConfig;
