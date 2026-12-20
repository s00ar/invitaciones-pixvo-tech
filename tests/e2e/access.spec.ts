import { test, expect } from "./fixtures";
import { fixturePassword, changedFixturePassword } from "./test-credentials";
test.use({ trace: "off", screenshot: "off" });
test("accesos de clientes · activación, claves, aislamiento, vinculación y vistas privadas", async ({
  page,
  browser,
  browserName,
}) => {
  const url = "/api/admin/access";
  const post = (data: unknown) => page.request.post(url, { data });
  const email = "pending@example.test";
  expect((await post({ action: "lookup", email })).status()).toBe(401);
  await page.goto("/login?next=%2Fadmin");
  await page.getByLabel("Email", { exact: true }).fill("admin@example.test");
  await page.getByLabel("Contraseña", { exact: true }).fill(fixturePassword);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page
    .getByRole("row")
    .filter({ hasText: "isa-xv" })
    .getByText("Gestionar acceso")
    .click();
  await expect(page.getByText(/Activación pendiente/)).toBeVisible();
  const pending = (await (await post({ action: "lookup", email })).json())
    .account;
  await page.setViewportSize({ width: 390, height: 844 });
  const eventId = (await (await post({ action: "lookup", email })).json())
    .events[0].id;
  await page.goto("/admin?evento=" + eventId);
  await expect(page.getByLabel("Correo del cliente")).toHaveValue(email);
  await expect(
    page.getByRole("button", { name: "Activar cuenta", exact: true }),
  ).toBeDisabled();
  await page.getByRole("checkbox", { name: /Confirmo que verifiqué/ }).check();
  await page
    .getByRole("button", { name: "Activar cuenta", exact: true })
    .click();
  const output = page.getByLabel("Mensaje privado");
  await expect(output).toBeVisible();
  const message = await output.inputValue();
  const key = message.match(/Contraseña: (\S+)/)?.[1];
  expect(!!key).toBe(true);
  expect(
    message.includes("/exclusivas/isa-xv/preview?piece=save-the-date"),
  ).toBe(true);
  expect(message.includes("/exclusivas/isa-xv/preview\n")).toBe(true);
  expect(message.includes("/" + eventId + "/respuestas")).toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  if (browserName === "chromium") {
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByText("Copiar mensaje para WhatsApp").click();
    await expect(page.getByText("Mensaje copiado")).toBeVisible();
    expect(
      (await page.evaluate(() => navigator.clipboard.readText())).replace(
        /\r\n/g,
        "\n",
      ) === message,
    ).toBe(true);
  }
  await page.getByText("Ocultar y descartar clave").click();
  await expect(output).toHaveCount(0);
  const client = await browser.newContext();
  try {
    const login = (password: string | undefined) =>
      client.request.post("/api/auth/login", { data: { email, password } });
    expect((await login(key)).ok()).toBe(true);
    const clientPage = await client.newPage();
    await clientPage.goto("/app");
    const isaCard = clientPage.locator(".event-card");
    await expect(
      isaCard.getByRole("link", { name: "Save the Date" }),
    ).toHaveAttribute("href", "/exclusivas/isa-xv/preview?piece=save-the-date");
    await expect(
      isaCard.getByRole("link", { name: "Ver diseño exclusivo" }),
    ).toHaveAttribute("href", "/exclusivas/isa-xv/preview");
    await clientPage.close();
    expect(
      (
        await client.request.post(url, { data: { action: "lookup", email } })
      ).status(),
    ).toBe(403);
    expect(
      (
        await client.request.post("/api/auth/password", {
          data: { password: changedFixturePassword },
        })
      ).ok(),
    ).toBe(true);
    expect((await login(key)).status()).toBe(401);
    expect((await login(changedFixturePassword)).ok()).toBe(true);
    expect(
      (
        await post({
          action: "activate",
          email,
          id: pending.id,
          version: pending.version,
          confirmed: true,
        })
      ).status(),
    ).toBe(409);
    expect(
      (await post({ action: "lookup", email: "admin@example.test" })).status(),
    ).toBe(403);
    const result = await post({ action: "lookup", email });
    expect(result.headers()["cache-control"]).toContain("no-store");
    const { account, password } = await result.json();
    expect(password === undefined).toBe(true);
    const reset = {
      action: "reset",
      email,
      id: account.id,
      version: account.version,
      confirmed: true,
    };
    expect((await post({ ...reset, confirmed: false })).status()).toBe(422);
    const changed = await (await post(reset)).json();
    expect(!!changed.password && key !== changed.password).toBe(true);
    expect((await post(reset)).status()).toBe(409);
    expect((await login(changed.password)).ok()).toBe(true);
    const newUser = {
      action: "create",
      email: "created@example.test",
      confirmed: true,
    };
    const created = await (await post(newUser)).json();
    expect(!!created.account?.active).toBe(true);
    expect((await post(newUser)).status()).toBe(409);
    const link = {
      action: "link",
      email: newUser.email,
      id: created.account.id,
      confirmed: true,
    };
    expect((await post({ ...link, eventId })).status()).toBe(409);
    const draft = await page.request.post("/api/invitations", {
      data: { templateId: "pixvo-glam-pink" },
    });
    const id = (await draft.json()).id;
    expect(!!id).toBe(true);
    const linked = await (await post({ ...link, eventId: id })).json();
    expect(linked.events[0].id).toBe(id);
    const audit = JSON.stringify(
      (await (await page.request.get("/api/admin")).json()).audit,
    );
    expect(
      audit.includes("access.activate") &&
        audit.includes("access.reset") &&
        audit.includes("access.link"),
    ).toBe(true);
    expect(
      [key, created.password, changed.password, email].some((s) =>
        audit.includes(s),
      ),
    ).toBe(false);
  } finally {
    await client.close();
  }
});
