// Extrae la paleta de las fotos de referencia y genera src/styles/tokens.css.
// Uso: npm run paleta
import { Vibrant } from "node-vibrant/node";
import fs from "node:fs";
import path from "node:path";

const PHOTOS_DIR = "referencias/fotos";
const OUT = "src/styles/tokens.css";

/** @typedef {[number, number, number]} Rgb */

/** @param {Rgb} rgb */
const rgbToHex = (rgb) =>
  "#" +
  rgb
    .map((c) =>
      Math.round(Math.min(255, Math.max(0, c)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

/** @param {Rgb} rgb */
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** @param {Rgb} a @param {Rgb} b */
const contrast = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
/** Mezcla con blanco (t > 0) o negro (t < 0). @param {Rgb} rgb @param {number} t @returns {Rgb} */
const shade = (rgb, t) => /** @type {Rgb} */ (rgb.map((c) => (t >= 0 ? c + (255 - c) * t : c * (1 + t))));

/** Aclara u oscurece `fg` hasta lograr `min` de contraste contra `bg`. */
const ensureContrast = (fg, bg, min) => {
  let out = fg;
  const lighten = luminance(bg) < 0.5;
  for (let i = 0; i < 100 && contrast(out, bg) < min; i++) out = shade(out, lighten ? 0.03 : -0.03);
  return out;
};

// 1. Recolectar swatches de las fotos de la SALA (las de cortes tienen tonos de piel, no de marca).
const roomPhotos = fs
  .readdirSync(PHOTOS_DIR)
  .filter((f) => /^(sala|letrero|caja)/.test(f))
  .map((f) => path.join(PHOTOS_DIR, f));

/** @type {Record<string, {rgb: Rgb, population: number}[]>} */
const byRole = {};
for (const file of roomPhotos) {
  const palette = await Vibrant.from(file).getPalette();
  for (const [role, swatch] of Object.entries(palette)) {
    if (!swatch) continue;
    (byRole[role] ??= []).push({ rgb: /** @type {Rgb} */ (swatch.rgb), population: swatch.population });
  }
}
/** Promedio ponderado por población de un rol. @param {string} role @returns {Rgb} */
const weighted = (role) => {
  const list = byRole[role] ?? [];
  const total = list.reduce((s, x) => s + x.population, 0) || 1;
  return /** @type {Rgb} */ (
    [0, 1, 2].map((i) => list.reduce((s, x) => s + x.rgb[i] * x.population, 0) / total)
  );
};

/** Quita la saturación (gris neutro), como la sala: piedra gris, negro y luz blanca. @param {Rgb} rgb @returns {Rgb} */
const neutral = (rgb) => {
  const v = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  return [v, v, v];
};

// 2. Asignar roles. Las fotos son oscuras con luz fría → modo oscuro, en grises neutros (sin acento de color).
const darkMuted = weighted("DarkMuted"); // carbón de las paredes
const lightMuted = weighted("LightMuted"); // gris claro del piso / luz LED
const bg = neutral(shade(darkMuted, -0.78));
const surface = neutral(shade(darkMuted, -0.55));
const line = neutral(shade(darkMuted, -0.1));
const ink = neutral(ensureContrast(shade(lightMuted, 0.6), surface, 12));
const muted = neutral(ensureContrast(shade(lightMuted, -0.3), surface, 5.2));
// Acento: el blanco de la luz LED de la sala (botones blancos con texto negro).
const accent = neutral(ensureContrast(shade(lightMuted, 0.8), surface, 14));
const accentInk = bg;

const tokens = {
  "--bg": bg,
  "--surface": surface,
  "--ink": ink,
  "--muted": muted,
  "--accent": accent,
  "--accent-ink": accentInk,
  "--line": line,
};

// 3. Verificar AA.
const checks = [
  ["--ink sobre --bg", ink, bg, 4.5],
  ["--ink sobre --surface", ink, surface, 4.5],
  ["--muted sobre --bg", muted, bg, 4.5],
  ["--muted sobre --surface", muted, surface, 4.5],
  ["--accent sobre --bg", accent, bg, 4.5],
  ["--accent sobre --surface", accent, surface, 4.5],
  ["--accent-ink sobre --accent", accentInk, accent, 4.5],
  ["--line sobre --bg (no texto)", line, bg, 1.4],
];
let ok = true;
for (const [label, fg, bgc, min] of checks) {
  const c = contrast(/** @type {Rgb} */ (fg), /** @type {Rgb} */ (bgc));
  const pass = c >= /** @type {number} */ (min);
  ok &&= pass;
  console.log(`${pass ? "✓" : "✗"} ${label}: ${c.toFixed(2)}:1 (mín ${min})`);
}
if (!ok) {
  console.error("La paleta no cumple AA. Revisa los ajustes.");
  process.exit(1);
}

const css = `/* Generado por scripts/paleta.mjs a partir de referencias/fotos. No editar a mano: npm run paleta */
:root {
  color-scheme: dark;
${Object.entries(tokens)
  .map(([k, v]) => `  ${k}: ${rgbToHex(/** @type {Rgb} */ (v))};`)
  .join("\n")}
}
`;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, css);
console.log(`\n${OUT} generado:\n${css}`);
