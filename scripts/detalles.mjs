// Texturas de detalle hechas desde las fotos de cerca (referencias/fotos):
//   reloj.jpg               → esfera del reloj "The Barber Shop" (las agujas son 3D y marcan la hora real)
//   lista-precios-salmo.jpg → afiche "Lista de precios", estandarte "Salmo 91" y frascos de dulces
//   perchero-capas.jpg      → capa de colores y ribete de cuadritos de las capas negras
// Uso: node scripts/detalles.mjs   (lo corre `npm run texturas` después de texturas.mjs)
import sharp from "sharp";
import fs from "node:fs";

const SRC = "referencias/fotos";
const TEX = "modelo/texturas";
fs.mkdirSync(TEX, { recursive: true });

// ---------------------------------------------------------------- homografía (corrige la perspectiva)
function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/** Matriz que lleva los puntos `from` a `to` (4 esquinas cada uno). */
function homography(from, to) {
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = from[i];
    const [u, v] = to[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  return [...solve(A, b), 1];
}

/** Recorta un cuadrilátero de la foto (TL, TR, BR, BL) y lo endereza a w×h. */
async function unwarp(file, corners, w, h) {
  const { data, info } = await sharp(`${SRC}/${file}`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const H = homography(
    [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ],
    corners,
  );
  const out = Buffer.alloc(w * h * 3);
  const sample = (x, y, c) => {
    const xi = Math.min(info.width - 1, Math.max(0, x));
    const yi = Math.min(info.height - 1, Math.max(0, y));
    return data[(yi * info.width + xi) * 3 + c];
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = H[6] * (x + 0.5) + H[7] * (y + 0.5) + 1;
      const sx = (H[0] * (x + 0.5) + H[1] * (y + 0.5) + H[2]) / d - 0.5;
      const sy = (H[3] * (x + 0.5) + H[4] * (y + 0.5) + H[5]) / d - 0.5;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const fx = sx - x0;
      const fy = sy - y0;
      for (let c = 0; c < 3; c++) {
        const top = sample(x0, y0, c) * (1 - fx) + sample(x0 + 1, y0, c) * fx;
        const bot = sample(x0, y0 + 1, c) * (1 - fx) + sample(x0 + 1, y0 + 1, c) * fx;
        out[(y * w + x) * 3 + c] = Math.round(top * (1 - fy) + bot * fy);
      }
    }
  return sharp(out, { raw: { width: w, height: h, channels: 3 } });
}

// ---------------------------------------------------------------- 1. Lista de precios (afiche negro y dorado)
// Esquinas del afiche en lista-precios-salmo.jpg (900×1600).
const poster = await unwarp(
  "lista-precios-salmo.jpg",
  [
    [79, 477],
    [433, 472],
    [439, 948],
    [83, 960],
  ],
  720,
  980,
);
await poster
  .resize(720, 980, { kernel: "lanczos3" })
  .modulate({ brightness: 1.04, saturation: 1.12 })
  .linear(1.12, -10)
  .sharpen({ sigma: 1.1 })
  .jpeg({ quality: 92 })
  .toFile(`${TEX}/lista-precios.jpg`);

// ---------------------------------------------------------------- 2. Estandarte "JB Barber · Salmo 91"
const banner = await unwarp(
  "lista-precios-salmo.jpg",
  [
    [563, 184],
    [820, 199],
    [806, 565],
    [512, 536],
  ],
  600,
  820,
);
await banner
  .modulate({ brightness: 1.06 })
  .linear(1.08, -6)
  .sharpen({ sigma: 1 })
  .jpeg({ quality: 90 })
  .toFile(`${TEX}/salmo-91.jpg`);

// ---------------------------------------------------------------- 3. Dulces dentro de los frascos
for (const [name, left, top, width, height] of [
  ["dulces-bigben", 497, 682, 122, 128],
  ["dulces-chocobreak", 662, 676, 122, 148],
]) {
  await sharp(`${SRC}/lista-precios-salmo.jpg`)
    .extract({ left, top, width, height })
    .resize(256, 256, { kernel: "lanczos3" })
    .modulate({ brightness: 1.1, saturation: 1.15 })
    .sharpen()
    .jpeg({ quality: 88 })
    .toFile(`${TEX}/${name}.jpg`);
}

// ---------------------------------------------------------------- 4. Capas del perchero
// Capa de colores (estampado morado/azul y blanco), recortada de perchero-capas.jpg (1200×1600).
await sharp(`${SRC}/perchero-capas.jpg`)
  .extract({ left: 262, top: 240, width: 150, height: 1150 })
  .resize(256, 1024, { fit: "fill", kernel: "lanczos3" })
  .modulate({ brightness: 1.05, saturation: 1.2 })
  .jpeg({ quality: 88 })
  .toFile(`${TEX}/capa-colores.jpg`);

// Capa negra con ribete de cuadritos blanco y negro en los dos lados y el borde de abajo.
{
  const W = 256;
  const H = 1024;
  const band = 9;
  const check = (x0, y0, w, h, horizontal) => {
    let s = "";
    const n = horizontal ? Math.ceil(w / 3) : Math.ceil(h / 3);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++) {
        if ((i + j) % 2) continue;
        const x = horizontal ? x0 + i * 3 : x0 + j * 3;
        const y = horizontal ? y0 + j * 3 : y0 + i * 3;
        s += `<rect x="${x}" y="${y}" width="3" height="3" fill="#e9e9e9"/>`;
      }
    return `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#161616"/>${s}`;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><linearGradient id="f" x1="0" x2="1"><stop offset="0" stop-color="#0d0d0f"/><stop offset="0.5" stop-color="#141416"/><stop offset="1" stop-color="#0d0d0f"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#f)"/>
    ${check(2, 0, band, H, false)}${check(W - band - 2, 0, band, H, false)}${check(0, H - band - 2, W, band, true)}
  </svg>`;
  await sharp(Buffer.from(svg)).png().toFile(`${TEX}/capa-ribete.png`);
}

// ---------------------------------------------------------------- 5. Esfera del reloj "The Barber Shop"
// Negra, borde de cordón dorado, números dorados con serifa y el emblema vintage al centro
// (poste de barbero, "The Barber Shop"). Sin agujas: las agujas son 3D y marcan la hora de Cartagena.
{
  const S = 1024;
  const c = S / 2;
  const gold = "url(#oro)";
  const nums = Array.from({ length: 12 }, (_, i) => {
    const n = i === 0 ? 12 : i;
    const a = (i / 12) * Math.PI * 2;
    const r = 388;
    return `<text x="${c + Math.sin(a) * r}" y="${c - Math.cos(a) * r + 34}" font-family="Georgia, 'Times New Roman', serif" font-weight="bold" font-size="${n >= 10 ? 96 : 104}" fill="${gold}" stroke="#5a4214" stroke-width="2" text-anchor="middle">${n}</text>`;
  }).join("");
  const beads = Array.from({ length: 120 }, (_, i) => {
    const a = (i / 120) * Math.PI * 2;
    return `<circle cx="${c + Math.cos(a) * 484}" cy="${c + Math.sin(a) * 484}" r="10" fill="url(#cuenta)"/>`;
  }).join("");
  const minuteTicks = Array.from({ length: 60 }, (_, i) => {
    if (i % 5 === 0) return "";
    const a = (i / 60) * Math.PI * 2;
    const r0 = 456;
    const r1 = 444;
    return `<line x1="${c + Math.sin(a) * r0}" y1="${c - Math.cos(a) * r0}" x2="${c + Math.sin(a) * r1}" y2="${c - Math.cos(a) * r1}" stroke="#b8923a" stroke-width="4" stroke-linecap="round"/>`;
  }).join("");
  // Poste de barbero: franjas rojas, blancas y azules en diagonal dentro de un cilindro.
  const stripes = Array.from({ length: 12 }, (_, i) => {
    const y = 330 + i * 34;
    const color = ["#b3262b", "#f1ece0", "#1f3f8f", "#f1ece0"][i % 4];
    return `<polygon points="470,${y} 554,${y - 34} 554,${y} 470,${y + 34}" fill="${color}"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">
  <defs>
    <radialGradient id="esfera" cx="0.45" cy="0.4" r="0.7"><stop offset="0" stop-color="#2a2622"/><stop offset="0.6" stop-color="#12100e"/><stop offset="1" stop-color="#050505"/></radialGradient>
    <linearGradient id="oro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d892"/><stop offset="0.45" stop-color="#d1a751"/><stop offset="1" stop-color="#8e6a26"/></linearGradient>
    <radialGradient id="cuenta" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#f6e3a8"/><stop offset="0.6" stop-color="#b48a3a"/><stop offset="1" stop-color="#4a3510"/></radialGradient>
    <radialGradient id="halo" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#6b4d22" stop-opacity="0.55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="vidrio" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0.35"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.08"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/></linearGradient>
    <clipPath id="poste"><rect x="470" y="330" width="84" height="380" rx="40"/></clipPath>
  </defs>
  <rect width="${S}" height="${S}" fill="#050505"/>
  <circle cx="${c}" cy="${c}" r="508" fill="#0b0b0b"/>
  <circle cx="${c}" cy="${c}" r="470" fill="url(#esfera)"/>
  ${beads}
  <circle cx="${c}" cy="${c}" r="466" fill="none" stroke="#3a2c10" stroke-width="4"/>
  ${minuteTicks}
  ${nums}
  <!-- emblema vintage -->
  <circle cx="${c}" cy="${c}" r="250" fill="url(#halo)"/>
  <path d="M332 600 Q512 690 692 600" fill="none" stroke="#b8923a" stroke-width="6"/>
  <path d="M352 432 Q512 372 672 432" fill="none" stroke="#b8923a" stroke-width="5"/>
  <circle cx="${c}" cy="300" r="44" fill="url(#oro)"/><circle cx="${c}" cy="300" r="30" fill="#9e2a22"/>
  <g clip-path="url(#poste)"><rect x="470" y="330" width="84" height="380" fill="#f1ece0"/>${stripes}<rect x="470" y="330" width="84" height="380" fill="url(#vidrio)"/></g>
  <rect x="456" y="318" width="112" height="22" rx="8" fill="url(#oro)"/><rect x="456" y="700" width="112" height="22" rx="8" fill="url(#oro)"/>
  <ellipse cx="${c}" cy="742" rx="88" ry="26" fill="#6b4318"/><ellipse cx="${c}" cy="736" rx="70" ry="16" fill="#9a6a2c"/>
  <text x="386" y="466" font-family="Georgia, serif" font-style="italic" font-size="44" fill="#efe6cf">The</text>
  <text x="${c}" y="540" font-family="'Segoe Script', 'Brush Script MT', 'Lucida Handwriting', cursive" font-weight="bold" font-size="122" fill="#efe6cf" stroke="#2a1c08" stroke-width="5" paint-order="stroke" text-anchor="middle">Barber</text>
  <text x="602" y="610" font-family="'Segoe Script', 'Brush Script MT', cursive" font-size="64" fill="#efe6cf" stroke="#2a1c08" stroke-width="4" paint-order="stroke" text-anchor="middle">Shop</text>
  <path d="M300 520 q-40 -30 -10 -70 M724 520 q40 -30 10 -70" fill="none" stroke="#b8923a" stroke-width="5" stroke-linecap="round"/>
</svg>`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 92 }).toFile(`${TEX}/reloj.jpg`);
}

console.log("Detalles listos: lista-precios, salmo-91, dulces, capas y reloj.");
