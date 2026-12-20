import { test, expect } from "./fixtures";
import { fixturePassword } from "./test-credentials";

test("agenda precargada y WhatsApp automático únicamente después de guardar asistencia", async ({
  page,
}) => {
  await page.route("https://wa.me/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<h1>WhatsApp de prueba</h1>",
    }),
  );
  await page.goto("/exclusivas/e2e-exclusive", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("button", { name: /Abrir invitación/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/evidence/exclusive-envelope-mobile.png",
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({
    path: "test-results/evidence/exclusive-envelope-desktop.png",
  });
  await page.getByRole("button", { name: /Abrir invitación/ }).click();
  const calendar = new URL(
    (await page
      .getByRole("link", { name: "Agendar este día en Google Calendar" })
      .getAttribute("href"))!,
  );
  expect(calendar.hostname).toBe("calendar.google.com");
  expect(calendar.searchParams.get("text")).toBe("Celebración de prueba");
  expect(calendar.searchParams.get("location")).toContain("Dirección ficticia");
  await page
    .getByLabel("Nombre y apellido de quien confirma")
    .fill("Familia de prueba automática");
  await page.getByLabel("Personas del grupo, incluyéndote").fill("2");
  await expect(
    page.getByLabel("Nombres y apellidos de los integrantes"),
  ).toHaveAttribute("required", "");
  await page.getByLabel("Personas del grupo, incluyéndote").fill("1");
  await expect(
    page.getByLabel("Nombres y apellidos de los integrantes"),
  ).not.toHaveAttribute("required", "");
  await page.route("**/api/public/e2e-exclusive/rsvp", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "No se pudo guardar la prueba" }),
    }),
  );
  await page.getByRole("button", { name: "Confirmar respuesta" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "No se pudo guardar la prueba" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/exclusivas\/e2e-exclusive$/);
  await page.unroute("**/api/public/e2e-exclusive/rsvp");
  await page.getByRole("button", { name: "Confirmar respuesta" }).click();
  await expect(page).toHaveURL(/^https:\/\/wa\.me\/5491100000000\?text=/);
  expect(new URL(page.url()).searchParams.get("text")).toContain(
    "1 persona(s)",
  );
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Email", { exact: true }).fill("owner@example.test");
  await page.getByLabel("Contraseña", { exact: true }).fill(fixturePassword);
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page).toHaveURL(/\/app$/);
  // Let development chunks finish before another full-document navigation.
  await page.waitForLoadState("networkidle");
  const replies = await (
    await page.request.get(
      "/api/invitations/cccccccc-cccc-4ccc-8ccc-cccccccccccc/rsvps",
    )
  ).json();
  expect(replies).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: "Familia de prueba automática",
        attendees: 1,
        message: "",
      }),
    ]),
  );
  await page.goto(
    "/app/invitaciones/cccccccc-cccc-4ccc-8ccc-cccccccccccc/respuestas",
    { waitUntil: "networkidle" },
  );
  const row = page
    .getByRole("row")
    .filter({ hasText: "Familia de prueba automática" });
  await row.getByRole("button", { name: "Editar", exact: true }).click();
  const form = page.getByRole("form", { name: "Editar invitado" });
  await form.getByLabel("Nombre de quien confirma").fill("Persona corregida");
  await form.getByLabel("Personas confirmadas").fill("2");
  await form.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(form).not.toBeVisible();
  const updated = page
    .getByRole("row")
    .filter({ hasText: "Persona corregida" });
  await expect(updated).toContainText("2 / 2");
  page.once("dialog", (dialog) => dialog.dismiss());
  await updated.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(updated).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await updated.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(updated).not.toBeVisible();
  await page.reload({ waitUntil: "networkidle" });
  await expect(
    page.getByRole("row").filter({ hasText: "Persona corregida" }),
  ).toHaveCount(0);
});

test("primera apertura móvil alinea el contenido incluso con fuente demorada", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let releaseFont!: () => void;
  const fontGate = new Promise<void>((resolve) => {
    releaseFont = resolve;
  });
  await page.route("**/BodoniModa-Italic.ttf", async (route) => {
    await fontGate;
    await route.continue();
  });
  await page.goto("/exclusivas/e2e-exclusive", {
    waitUntil: "domcontentloaded",
  });
  await page.getByRole("button", { name: /Abrir invitación/ }).click();
  releaseFont();
  await expect
    .poll(() =>
      page
        .locator("#azul-content")
        .evaluate((node) => Math.abs(node.getBoundingClientRect().top)),
    )
    .toBeLessThan(2);
  await page.screenshot({
    path: "test-results/evidence/exclusive-first-opening-mobile.png",
  });
});
