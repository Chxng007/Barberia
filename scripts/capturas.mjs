// Capturas de entrega: sala (escritorio y móvil), cada modal y cada sección.
// Uso: con el sitio corriendo (npm start), `node scripts/capturas.mjs http://localhost:3000`
import { chromium, devices } from "@playwright/test";

const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = "entrega/capturas";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

for (const [name, ctxOpts] of [
  ["escritorio", { viewport: { width: 1440, height: 900 } }],
  ["movil", { ...devices["Pixel 7"] }],
]) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  await page.goto(BASE);
  await page.mouse.move(200, 200);
  await page.mouse.click(5, 400);
  await page.waitForFunction(
    () => document.querySelector('[data-testid="room-3d"]')?.className.includes("opacity-100"),
    null,
    { timeout: 60000 },
  );
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/${name}-sala.png` });

  const bar = page.getByRole("navigation", { name: "Acciones de la sala" });
  for (const [label, file, testId] of [
    ["Agendar turno", "modal-agenda", "booking-modal"],
    ["Servicios y precios", "modal-servicios", "services-modal"],
    ["Cortes", "modal-cortes", "gallery-modal"],
    ["Cómo llegar", "modal-como-llegar", "info-modal"],
  ]) {
    await bar.getByRole("button", { name: label }).click();
    await page.getByTestId(testId).waitFor();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/${name}-${file}.png` });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1000);
  }
  await bar.getByRole("button", { name: "Música" }).click();
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `${OUT}/${name}-musica-tv.png` });

  for (const id of ["servicios", "cortes", "barbero", "ubicacion", "preguntas"]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);
    await page.locator(`#${id}`).screenshot({ path: `${OUT}/${name}-seccion-${id}.png` });
  }
  await page.locator("footer").screenshot({ path: `${OUT}/${name}-footer.png` });
  await ctx.close();
}
await browser.close();
console.log("Capturas en", OUT);
