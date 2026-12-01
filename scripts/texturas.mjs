// Prepara texturas y fotos web a partir de referencias/fotos.
// Salida: modelo/texturas/*.png (para Blender) y public/cortes/*.webp, public/marca/*.
import sharp from "sharp";
import fs from "node:fs";

const SRC = "referencias/fotos";
const TEX = "modelo/texturas";
fs.mkdirSync(TEX, { recursive: true });
fs.mkdirSync("public/cortes", { recursive: true });
fs.mkdirSync("public/marca", { recursive: true });

// 1. Logo circular recortado del letrero (foto letrero-logo.jpg, 1200×1600).
const logoSize = 1024;
const circle = Buffer.from(
  `<svg width="${logoSize}" height="${logoSize}"><circle cx="${logoSize / 2}" cy="${logoSize / 2}" r="${logoSize / 2}" fill="#fff"/></svg>`,
);
const logoSquare = await sharp(`${SRC}/letrero-logo.jpg`)
  .extract({ left: 78, top: 286, width: 1034, height: 1034 })
  .resize(logoSize, logoSize)
  .modulate({ brightness: 1.08 })
  .toBuffer();
await sharp(logoSquare)
  .composite([{ input: circle, blend: "dest-in" }])
  .png()
  .toFile(`${TEX}/logo.png`);
await sharp(`${TEX}/logo.png`).resize(512, 512).webp({ quality: 85 }).toFile("public/marca/logo.webp");
await sharp(`${TEX}/logo.png`).resize(256, 256).png().toFile("public/marca/logo-256.png");

// 2. Papel tapiz de piedra: tira inferior de la foto del letrero, en espejo 2×2 para que sea continua.
const strip = await sharp(`${SRC}/letrero-logo.jpg`)
  .extract({ left: 0, top: 1380, width: 1200, height: 220 })
  .resize(1024, 256)
  .modulate({ brightness: 0.36, saturation: 0.15 })
  .linear(1.45, -14)
  .toBuffer();
const flop = await sharp(strip).flop().toBuffer();
const flip = await sharp(strip).flip().toBuffer();
const flipflop = await sharp(strip).flip().flop().toBuffer();
await sharp({ create: { width: 2048, height: 512, channels: 3, background: "#000" } })
  .composite([
    { input: strip, left: 0, top: 0 },
    { input: flop, left: 1024, top: 0 },
    { input: flip, left: 0, top: 256 },
    { input: flipflop, left: 1024, top: 256 },
  ])
  .resize(1024, 256)
  .png()
  .toFile(`${TEX}/pared-piedra.png`);

// 3. Porcelanato gris claro tipo mármol con junta (2×2 baldosas por textura).
const floorSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
  <filter id="m"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.012" numOctaves="4" seed="7"/>
    <feColorMatrix values="0 0 0 0 0.64  0 0 0 0 0.64  0 0 0 0 0.63  0 0 0 -1.6 1.1"/></filter>
  <rect width="1024" height="1024" fill="#8f8f8c"/>
  <rect width="1024" height="1024" filter="url(#m)"/>
  <g stroke="#8d8d8a" stroke-width="5" fill="none">
    <rect x="2" y="2" width="508" height="508"/><rect x="514" y="2" width="508" height="508"/>
    <rect x="2" y="514" width="508" height="508"/><rect x="514" y="514" width="508" height="508"/>
  </g></svg>`;
await sharp(Buffer.from(floorSvg)).png().toFile(`${TEX}/piso.png`);

// 4. Techo negro irregular.
const ceilingSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
  <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.05" numOctaves="3" seed="3"/>
    <feColorMatrix values="0 0 0 0 0.12  0 0 0 0 0.12  0 0 0 0 0.12  0 0 0 -1.2 0.9"/></filter>
  <rect width="512" height="512" fill="#060606"/><rect width="512" height="512" filter="url(#n)"/></svg>`;
await sharp(Buffer.from(ceilingSvg)).png().toFile(`${TEX}/techo.png`);

// 5. Fotos de cortes para la galería (varios anchos; next/image genera AVIF/WebP).
for (const f of fs.readdirSync(SRC).filter((x) => x.startsWith("corte-"))) {
  const name = f.replace(".jpg", "");
  await sharp(`${SRC}/${f}`)
    .resize({ width: 1200, withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(`public/cortes/${name}.jpg`);
}
// Foto del barbero/estación para la sección "El barbero" (no hay retrato: se usa la caja de máquinas).
await sharp(`${SRC}/caja-maquinas.jpg`)
  .resize({ width: 1200 })
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile("public/marca/estacion.jpg");
console.log("Texturas y fotos listas.");

// 6. Poste de barbero (rayas diagonales negro/blanco) y miniaturas de cortes para los cuadros del modelo.
const poleSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <rect width="256" height="256" fill="#f2f2ee"/>
  <g fill="#111">${[-2, -1, 0, 1, 2].map((i) => `<polygon points="${i * 128},256 ${i * 128 + 64},256 ${i * 128 + 320},0 ${i * 128 + 256},0"/>`).join("")}</g>
  <g fill="#c9ce22" opacity="0.9">${[-2, -1, 0, 1, 2].map((i) => `<polygon points="${i * 128 + 64},256 ${i * 128 + 80},256 ${i * 128 + 336},0 ${i * 128 + 320},0"/>`).join("")}</g></svg>`;
await sharp(Buffer.from(poleSvg)).png().toFile(`${TEX}/poste.png`);
for (const name of ["corte-fade-rizos", "corte-mullet-burst", "corte-fade-afro-linea"]) {
  await sharp(`${SRC}/${name}.jpg`)
    .resize(384, 512, { fit: "cover" })
    .jpeg({ quality: 85 })
    .toFile(`${TEX}/${name}.jpg`);
}
console.log("Poste y cuadros listos.");

// 7. Recortes reales de las fotos para afiches, letreros y la vista por la ventana (modelo fiel).
const CROPS = {
  "afiche-portapapeles": ["sala-sofa-luz-hexagonal", 640, 605, 60, 80],
  "afiche-cuadro-barber": ["sala-sofa-luz-hexagonal", 715, 578, 65, 65],
  "afiche-foto-chica": ["sala-sofa-luz-hexagonal", 690, 652, 45, 58],
  "afiche-placa-verde": ["sala-sofa-luz-hexagonal", 748, 656, 56, 42],
  "afiche-barberia": ["sala-sofa-luz-hexagonal", 802, 605, 88, 108],
  "afiche-jb-chico": ["sala-sofa-luz-hexagonal", 652, 703, 48, 60],
  "lista-precios": ["sala-puerta-negra-silla", 1040, 342, 92, 102],
  certificado: ["sala-puerta-negra-silla", 1133, 306, 84, 74],
  "qr-paga": ["sala-puerta-negra-silla", 1222, 343, 58, 58],
  "vista-ventana": ["sala-entrada-ventana-televisor", 752, 458, 182, 215],
};
for (const [name, [file, left, top, width, height]] of Object.entries(CROPS)) {
  await sharp(`${SRC}/${file}.jpg`)
    .extract({ left, top, width, height })
    .resize(256, Math.round((256 * height) / width), { kernel: "lanczos3" })
    .sharpen()
    .jpeg({ quality: 90 })
    .toFile(`${TEX}/${name}.jpg`);
}

// 8. Cuero capitoneado (rombos) de la silla, mármol gris de las sillas de espera y reloj.
const quilt = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <rect width="256" height="256" fill="#151515"/>
  <g stroke="#060606" stroke-width="5"><path d="M0 0 L256 256 M-128 0 L128 256 M128 0 L384 256 M256 0 L0 256 M384 0 L128 256 M128 0 L-128 256"/></g>
  <g stroke="#2a2a2a" stroke-width="1.5"><path d="M0 4 L252 256 M-128 4 L124 256 M128 4 L380 256 M256 4 L4 256 M384 4 L132 256 M128 4 L-124 256"/></g></svg>`;
await sharp(Buffer.from(quilt)).png().toFile(`${TEX}/capitoneado.png`);
const marble = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <filter id="m"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.09" numOctaves="4" seed="11"/>
  <feColorMatrix values="0 0 0 0 0.85  0 0 0 0 0.85  0 0 0 0 0.84  0 0 0 -2.6 1.3"/></filter>
  <rect width="256" height="256" fill="#2a2a2a"/><rect width="256" height="256" filter="url(#m)" opacity="0.55"/></svg>`;
await sharp(Buffer.from(marble)).png().toFile(`${TEX}/asiento-marmol.png`);
const ticks = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  return `<text x="${128 + Math.sin(a) * 92}" y="${136 - Math.cos(a) * 92}" font-family="Georgia" font-size="22" fill="#c9a24a" text-anchor="middle">${i === 0 ? 12 : i}</text>`;
}).join("");
const clock = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <rect width="256" height="256" fill="#000"/><circle cx="128" cy="128" r="124" fill="#141414" stroke="#2b2b2b" stroke-width="6"/>${ticks}
  <line x1="128" y1="128" x2="80" y2="96" stroke="#c9a24a" stroke-width="7" stroke-linecap="round"/>
  <line x1="128" y1="128" x2="176" y2="60" stroke="#c9a24a" stroke-width="5" stroke-linecap="round"/><circle cx="128" cy="128" r="7" fill="#c9a24a"/></svg>`;
await sharp(Buffer.from(clock)).png().toFile(`${TEX}/reloj.png`);
// Caja de regalo navideña de la repisa (foto 1)
const gift = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="256"><rect width="128" height="256" fill="#5b4126"/>
  <rect x="10" y="20" width="108" height="216" fill="#e8e2d4"/><polygon points="64,50 30,190 98,190" fill="#2f5a34"/><rect x="58" y="190" width="12" height="20" fill="#6b3d1f"/>
  <circle cx="54" cy="120" r="5" fill="#b3262b"/><circle cx="76" cy="150" r="5" fill="#b3262b"/></svg>`;
await sharp(Buffer.from(gift)).png().toFile(`${TEX}/caja-navidad.png`);
console.log("Recortes y texturas de detalle listos.");

// 9. Máquinas y accesorios recortados de la foto caja-maquinas.jpg (caras frontales, modelo fiel).
const CLIPPERS = {
  // recortes INTERIORES del cuerpo de cada máquina (sin fondo): [izq, arriba, ancho, alto] en píxeles de la foto
  "maq-1-shaver-azul": [228, 674, 90, 128],
  "maq-2-azul": [290, 563, 50, 88],
  "maq-3-wmark-shaver": [379, 618, 72, 98],
  "maq-4-negra": [411, 548, 50, 40],
  "maq-5-trimmer-oro": [552, 563, 40, 167],
  "maq-6-clipper-oro": [652, 548, 46, 182],
  "maq-7-compact-trimmer": [762, 558, 48, 178],
  "maq-8-compact-clipper": [872, 548, 54, 190],
  "maq-9-kemei": [940, 563, 64, 156],
  "acc-brocha": [442, 698, 58, 98],
  "acc-estuche": [515, 740, 115, 55],
  "acc-peine-morado": [692, 738, 86, 54],
};
for (const [name, [left, top, width, height]] of Object.entries(CLIPPERS)) {
  await sharp(`${SRC}/caja-maquinas.jpg`)
    .extract({ left, top, width, height })
    .resize({ width: Math.min(512, width * 2) })
    .sharpen()
    .jpeg({ quality: 92 })
    .toFile(`${TEX}/${name}.jpg`);
}
// Pantalla del aire acondicionado con "23" (fotos 2, 3, 4)
const acDisplay = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64"><rect width="128" height="64" rx="8" fill="#f1f1ee"/>
  <text x="64" y="47" font-family="Helvetica" font-weight="700" font-size="40" fill="#7fb6e0" text-anchor="middle">23</text></svg>`;
await sharp(Buffer.from(acDisplay)).png().toFile(`${TEX}/ac-display.png`);
console.log("Máquinas y accesorios listos.");
