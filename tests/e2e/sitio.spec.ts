import { expect, test, type Page } from "@playwright/test";

// Horario de demostración (NEXT_PUBLIC_DEMO_SCHEDULE=1): lun–sáb 9:00–20:00, turnos de 40 min, America/Bogota.
const BOGOTA = (iso: string) => new Date(`${iso}-05:00`);

async function noConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    // YouTube y WebGL por software pueden dejar avisos ajenos al sitio.
    if (m.type() === "error" && !/youtube|GPU stall|WebGL/i.test(m.text())) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

const actions = (page: Page) => page.getByRole("navigation", { name: "Acciones de la sala" });

test("la página carga sin errores en consola", async ({ page }) => {
  const errors = await noConsoleErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "JB Barber Shop" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Servicios y precios" })).toBeAttached();
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});

test("cada hotspot abre su acción", async ({ page }) => {
  await page.goto("/");
  const bar = actions(page);

  await bar.getByRole("button", { name: "Agendar turno" }).click();
  await expect(page.getByTestId("booking-modal")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("booking-modal")).toBeHidden();

  await bar.getByRole("button", { name: "Servicios y precios" }).click();
  await expect(page.getByTestId("services-modal")).toBeVisible();
  await page.keyboard.press("Escape");

  await bar.getByRole("button", { name: "Cortes" }).click();
  await expect(page.getByTestId("gallery-modal")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("gallery-modal").getByText("Foto 2 de 6")).toBeVisible();
  await page.keyboard.press("Escape");

  await bar.getByRole("button", { name: "Cómo llegar" }).click();
  await expect(page.getByTestId("info-modal")).toBeVisible();
  await page.keyboard.press("Escape");

  await bar.getByRole("button", { name: "Música" }).click();
  await expect(
    page.getByRole("region", { name: "Música" }).getByRole("button", { name: /Pausar|Reproducir/ }),
  ).toBeVisible();
});

test("el modal de agenda arma bien el enlace de WhatsApp", async ({ page }) => {
  await page.clock.install({ time: BOGOTA("2026-12-02T10:15:00") });
  await page.goto("/");
  await actions(page).getByRole("button", { name: "Agendar turno" }).click();
  const modal = page.getByTestId("booking-modal");
  await modal.getByRole("button", { name: /Corte \+ barba/ }).click();
  await modal.locator('[data-slot="11:00"]').click();
  await modal.getByLabel("Tu nombre").fill("Ana María");
  await modal.getByRole("button", { name: "Continuar" }).click();
  const link = modal.getByTestId("confirm-whatsapp");
  const href = await link.getAttribute("href");
  expect(href).toMatch(/^https:\/\/wa\.me\/\?text=/);
  const text = decodeURIComponent(href!.split("text=")[1]!);
  expect(text).toContain("Servicio: Corte + barba");
  expect(text).toMatch(/Hora: 11:00/);
  expect(text).toContain("Nombre: Ana María");
  expect(text).toMatch(/miércoles, 2 de diciembre/);
  await expect(
    modal.getByText("Tu turno queda confirmado cuando el barbero te responda por WhatsApp."),
  ).toBeVisible();
});

test("las horas pasadas están desactivadas (reloj simulado)", async ({ page }) => {
  await page.clock.install({ time: BOGOTA("2026-12-02T15:05:00") });
  await page.goto("/");
  await actions(page).getByRole("button", { name: "Agendar turno" }).click();
  const modal = page.getByTestId("booking-modal");
  await modal
    .getByRole("button", { name: /^Corte/ })
    .first()
    .click();
  await expect(modal.locator('[data-slot="09:00"]')).toBeDisabled();
  await expect(modal.locator('[data-slot="15:00"]')).toBeDisabled();
  await expect(modal.locator('[data-slot="15:40"]')).toBeEnabled(); // empieza en 35 min > margen de 30
  await expect(modal.locator('[data-slot="19:00"]')).toBeEnabled();
});

test("la agenda se reinicia a medianoche", async ({ page }) => {
  await page.clock.install({ time: BOGOTA("2026-12-02T23:58:30") });
  await page.goto("/");
  await actions(page).getByRole("button", { name: "Agendar turno" }).click();
  const modal = page.getByTestId("booking-modal");
  await modal
    .getByRole("button", { name: /^Corte/ })
    .first()
    .click();
  await expect(modal.getByTestId("closed-today")).toContainText("Hoy ya cerramos");
  await page.clock.runFor("02:00");
  await expect(modal.locator('[data-slot="09:00"]')).toBeEnabled();
  await expect(modal.getByText(/jueves, 3 de diciembre/)).toBeVisible();
});

test("el respaldo sin WebGL funciona", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error -- se simula un navegador sin WebGL
    HTMLCanvasElement.prototype.getContext = function (type: string, ...rest: unknown[]) {
      if (/webgl/i.test(type)) return null;
      return (original as (this: HTMLCanvasElement, ...a: unknown[]) => unknown).call(this, type, ...rest);
    };
  });
  await page.goto("/");
  await page.mouse.click(10, 300);
  await page.waitForTimeout(800);
  await expect(page.getByTestId("room-fallback")).toBeVisible();
  await expect(page.getByTestId("room-3d")).toHaveCount(0);
  await page.getByTestId("room-fallback").locator('[data-hotspot="chair"]:visible').first().click();
  await expect(page.getByTestId("booking-modal")).toBeVisible();
});

test("la sala 3D carga y sus hotspots responden", async ({ page }) => {
  await page.goto("/");
  await page.mouse.click(10, 300); // primer gesto: carga el 3D
  await expect(page.getByTestId("room-3d")).toHaveClass(/opacity-100/, { timeout: 30_000 });
  const chair = page.getByTestId("room-3d").locator('[data-hotspot="chair"]');
  await expect(chair).toBeAttached();
  await chair.click({ force: true });
  await expect(page.getByTestId("booking-modal")).toBeVisible();
});

test("los modales se cierran con Esc", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: "Agendar" }).click();
  await expect(page.getByTestId("booking-modal")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("booking-modal")).toBeHidden();
});
