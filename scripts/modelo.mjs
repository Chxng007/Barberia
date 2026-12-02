// Comprime el modelo exportado por Blender y prepara los recursos de la sala para la web.
// Requisito: haber corrido `npm run modelo:blender` (genera modelo/salida/*).
// Uso: npm run modelo
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import crypto from "node:crypto";
import sharp from "sharp";

const IN = "modelo/salida";
fs.mkdirSync("public/modelos", { recursive: true });
fs.mkdirSync("public/sala", { recursive: true });

// 1. GLB: meshopt, texturas WebP ≤ 2048 px, deduplicación y prune.
//    Se conservan nombres de nodos (Chair, TV_Screen…) y el segundo set de UV (lightmap).
execFileSync(
  "npx",
  [
    "gltf-transform",
    "optimize",
    `${IN}/barberia-raw.glb`,
    "public/modelos/barberia.glb",
    "--compress",
    "meshopt",
    "--texture-compress",
    "webp",
    "--texture-size",
    "2048",
    "--flatten",
    "false",
    "--join",
    "false",
    "--instance",
    "false",
    "--palette",
    "false",
    "--simplify",
    "false",
    "--prune-attributes",
    "false",
  ],
  { stdio: "inherit", shell: process.platform === "win32" },
);

// 2. Lightmap y panorama de reflejos.
await sharp(`${IN}/lightmap.png`).median(3).webp({ quality: 82 }).toFile("public/modelos/lightmap.webp");
await sharp(`${IN}/env.png`).webp({ quality: 80 }).toFile("public/modelos/env.webp");

// 3. Pósters (LCP) y Open Graph.
await sharp(`${IN}/poster.png`)
  .flatten({ background: "#0e0e0e" })
  .webp({ quality: 74 })
  .toFile("public/sala/poster.webp");
await sharp(`${IN}/poster.png`)
  .flatten({ background: "#0e0e0e" })
  .resize(960)
  .webp({ quality: 70 })
  .toFile("public/sala/poster-960.webp");
await sharp(`${IN}/poster-movil.png`)
  .flatten({ background: "#0e0e0e" })
  .webp({ quality: 72 })
  .toFile("public/sala/poster-movil.webp");

const logo = await sharp("modelo/texturas/logo.png").resize(260, 260).png().toBuffer();
const shade = Buffer.from(
  `<svg width="1200" height="630"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#0e0e0e" stop-opacity="0.92"/><stop offset="0.55" stop-color="#0e0e0e" stop-opacity="0.35"/><stop offset="1" stop-color="#0e0e0e" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/></svg>`,
);
await sharp(`${IN}/og.png`)
  .flatten({ background: "#0e0e0e" })
  .resize(1200, 630)
  .composite([
    { input: shade, left: 0, top: 0 },
    { input: logo, left: 70, top: 185 },
  ])
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile("public/og.jpg");

// 4. Datos de la escena para el código (escala del lightmap y hotspots proyectados en los pósters).
const meta = JSON.parse(fs.readFileSync(`${IN}/meta.json`, "utf8"));
// Versión por contenido: las URLs cambian cuando cambia el modelo (los archivos tienen caché larga).
const hash = crypto.createHash("sha1");
for (const f of [
  "public/modelos/barberia.glb",
  "public/modelos/lightmap.webp",
  "public/modelos/env.webp",
  "public/sala/poster.webp",
  "public/sala/poster-movil.webp",
])
  hash.update(fs.readFileSync(f));
meta.version = hash.digest("hex").slice(0, 10);
// Pósters con la versión en el nombre (next/image no admite ?v= en imágenes locales).
for (const f of fs.readdirSync("public/sala"))
  if (/-[0-9a-f]{10}\.webp$/.test(f)) fs.unlinkSync(`public/sala/${f}`);
fs.copyFileSync("public/sala/poster.webp", `public/sala/poster-${meta.version}.webp`);
fs.copyFileSync("public/sala/poster-movil.webp", `public/sala/poster-movil-${meta.version}.webp`);
// Solo se publican los pósters versionados.
for (const f of ["poster.webp", "poster-960.webp", "poster-movil.webp"])
  fs.rmSync(`public/sala/${f}`, { force: true });
fs.writeFileSync("src/data/room.generated.json", JSON.stringify(meta, null, 2) + "\n");

for (const f of [
  "public/modelos/barberia.glb",
  "public/modelos/lightmap.webp",
  "public/modelos/env.webp",
  "public/og.jpg",
]) {
  console.log(`${f}: ${(fs.statSync(f).size / 1024).toFixed(0)} KB`);
}
