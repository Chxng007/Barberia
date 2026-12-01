# JB Barber Shop — sitio web con la sala en 3D

Sitio de solo vista (sin base de datos ni backend) para **JB Barber Shop (Jhanky Barber)**.
Lo principal es la **sala**: el cuarto real de la barbería modelado en 3D como un diorama isométrico,
explorable, con puntos interactivos. Los turnos y las consultas se cierran por **WhatsApp**.

Hecho con Next.js 16 (App Router), React Three Fiber + drei, Tailwind CSS 4, Radix Dialog, motion y zustand.

## Instalar y correr

```bash
npm install
npx playwright install chromium   # solo para las pruebas
npm run dev                        # http://localhost:3000
```

Producción local:

```bash
npm run build
npm start
```

Verificación completa (lint + tipos + build):

```bash
npm run check
```

Pruebas (unitarias de la agenda + Playwright en escritorio y móvil):

```bash
npm test
```

## Qué hace cada parte

| Parte | Dónde |
|---|---|
| Sala 3D (canvas, cámara, hotspots, televisor) | `src/components/room/` |
| Modales (agenda, servicios, cortes, cómo llegar) | `src/components/modals/` |
| Secciones (servicios, cortes, barbero, ubicación, preguntas, footer) | `src/components/sections/` |
| Datos del negocio | `src/data/` |
| Agenda (funciones puras) y WhatsApp | `src/lib/schedule.ts`, `src/lib/whatsapp.ts` |
| Música (YouTube IFrame API) | `src/components/music/` |
| Modelo 3D (Blender) | `modelo/barberia.py` |
| Lectura de las fotos | `referencias/LECTURA.md` |

## Cambiar datos, precios, fotos y canciones

Todo está en `src/data/`. Lo que falta está marcado con `TODO:`, y la página muestra un texto neutro
mientras tanto. Nada se inventó.

- **Negocio** (`business.ts`): WhatsApp (con indicativo, sin `+`, ej. `573001234567`), dirección, ciudad,
  zona horaria (ej. `America/Bogota`), horario por día, duración del turno, Instagram, TikTok, nombre e
  historia del barbero.
  - Horario: `hours: { 0: null, 1: { open: "09:00", close: "20:00" }, … }` (0 = domingo, `null` = cerrado).
  - Con horario y duración, la agenda genera sola los turnos de hoy y se reinicia a medianoche.
- **Servicios** (`services.ts`): nombre, precio (`null` = "Consultar por WhatsApp") y duración. Precios en pesos colombianos (COP); cámbialo en `currency` si hace falta.
- **Cortes** (`gallery.ts`): copia la foto a `public/cortes/` y agrega una entrada con su texto alternativo y estilos.
- **Preguntas frecuentes** (`faq.ts`): solo se publican las preguntas que tienen respuesta.
- **Canciones** (`music.ts`): IDs de videos oficiales de YouTube (la parte después de `v=` en el enlace).

## Regenerar la paleta, las texturas y el modelo

```bash
npm run paleta      # colores desde las fotos → src/styles/tokens.css (comprueba contraste AA)
npm run texturas    # texturas y recortes desde referencias/fotos → modelo/texturas, public/cortes, public/marca
npm run modelo:blender   # Blender en modo sin interfaz: modela, hornea la luz y exporta (≈ 5–10 min)
npm run modelo      # comprime el GLB (meshopt + WebP) y prepara pósters, lightmap y og.jpg
```

Para revisar el modelo sin hornear, con vistas de comparación contra las fotos:

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b -P modelo/barberia.py -- --vistas
```

Las imágenes quedan en `modelo/salida/vista-*.png` (esa carpeta no se sube a git; el sitio solo usa lo que
`npm run modelo` deja en `public/`). Para regenerar el modelo hace falta Blender instalado
(en Windows/Linux, cambia la ruta de Blender en el script `modelo:blender` de `package.json`).

## Publicar en Vercel

1. Sube el proyecto a un repositorio de GitHub.
2. En [vercel.com](https://vercel.com), elige **Add New → Project** e importa el repositorio.
3. Framework: Next.js (se detecta solo). No cambies los comandos.
4. (Opcional) En **Environment Variables** agrega `NEXT_PUBLIC_SITE_URL` con tu dominio propio
   (ej. `https://jbbarbershop.com`). Si no la pones, se usa el dominio `.vercel.app` del proyecto.
5. Haz clic en **Deploy**.
6. Dominio propio: en **Settings → Domains** agrégalo y sigue las instrucciones de DNS.

No agregues `NEXT_PUBLIC_DEMO_SCHEDULE` en producción: solo sirve para pruebas.

## Accesibilidad y respaldo

- Todo lo que se hace en la sala 3D también se puede hacer con los botones bajo la sala y con el teclado.
- Sin WebGL, en equipos de bajo rendimiento o con "reducir movimiento", se muestra el póster de la sala
  con los mismos puntos interactivos.
- La música solo suena cuando el visitante la pide; se usa el reproductor oficial de YouTube (sin alojar audio).
