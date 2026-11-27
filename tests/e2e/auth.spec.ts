import { expect, test, type APIRequestContext } from "@playwright/test";

type MailSearch = { messages?: Array<{ ID: string }> };
type MailMessage = { HTML?: string; Text?: string };

async function authLink(request: APIRequestContext, email: string, marker: string) {
  await expect
    .poll(
      async () => {
        const response = await request.get(
          `http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
        );
        if (!response.ok()) return "";
        const search = (await response.json()) as MailSearch;
        for (const item of search.messages ?? []) {
          const detail = await request.get(
            `http://127.0.0.1:54324/api/v1/message/${item.ID}`,
          );
          const message = (await detail.json()) as MailMessage;
          const body = `${message.HTML ?? ""}\n${message.Text ?? ""}`;
          const href = body.match(/https?:\/\/[^\s"'<>]+/g)?.find((url) =>
            url.includes(marker),
          );
          if (href) return href.replace(/&amp;/g, "&");
        }
        return "";
      },
      { timeout: 15_000, intervals: [250, 500, 1_000] },
    )
    .not.toBe("");

  const response = await request.get(
    `http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
  );
  const search = (await response.json()) as MailSearch;
  for (const item of search.messages ?? []) {
    const detail = await request.get(
      `http://127.0.0.1:54324/api/v1/message/${item.ID}`,
    );
    const message = (await detail.json()) as MailMessage;
    const body = `${message.HTML ?? ""}\n${message.Text ?? ""}`;
    const href = body.match(/https?:\/\/[^\s"'<>]+/g)?.find((url) =>
      url.includes(marker),
    );
    if (href) return href.replace(/&amp;/g, "&");
  }
  throw new Error("No se encontró el enlace sintético en Mailpit.");
}

test.describe("Supabase Auth local", () => {
  test("registro, confirmación, sesión, recuperación y cierre", async ({ page, request }) => {
    const statusResponse = await request.get("/api/auth/status");
    const status = (await statusResponse.json()) as { configured: boolean };
    test.skip(!status.configured, "requiere la pila Supabase local y variables públicas");

    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const email = `c02-${suffix}@example.com`;
    const oldPassword = "Synthetic-C02-Password-1!";
    const newPassword = "Synthetic-C02-Password-2!";

    await page.goto("/cuenta");
    await page.getByRole("tab", { name: "Crear cuenta" }).click();
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña").fill(oldPassword);
    await page.getByRole("button", { name: "Registrarme" }).click();
    await expect(page.getByRole("status")).toContainText("Revisa el correo local");

    await page.goto(await authLink(request, email, "type=email"));
    await expect(page).toHaveURL(/\/cuenta/);
    const protectedResponse = await page.goto("/cuenta/seguridad");
    const protectedHeaders = protectedResponse?.headers();
    expect(protectedHeaders?.["cache-control"]).toContain("no-store");
    const protectedVary =
      protectedHeaders?.["vary"]
        ?.split(",")
        .map((value) => value.trim().toLowerCase()) ?? [];
    expect(protectedVary).toEqual(
      expect.arrayContaining([
        "rsc",
        "next-router-state-tree",
        "next-router-prefetch",
        "next-router-segment-prefetch",
        "accept-encoding",
      ]),
    );
    await expect(page.getByText("Identidad verificada en servidor")).toBeVisible();
    const authCookies = (await page.context().cookies()).filter((cookie) =>
      cookie.name.startsWith("sb-"),
    );
    expect(authCookies.length).toBeGreaterThan(0);
    expect(authCookies.every((cookie) => cookie.httpOnly)).toBe(true);
    expect(authCookies.every((cookie) => cookie.sameSite === "Lax")).toBe(true);
    expect(authCookies.every((cookie) => !cookie.secure)).toBe(true);
    await page.reload();
    await expect(page.getByText(email)).toBeVisible();

    // A missing/expired cookie must never grant access to the protected page.
    await page.context().clearCookies();
    await page.goto("/cuenta/seguridad");
    await expect(page).toHaveURL(/sesion-caducada/);
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña").fill(oldPassword);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page).toHaveURL(/\/cuenta\/seguridad/);

    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(page).toHaveURL(/\/cuenta\?mensaje=sesion-cerrada/);
    await page.goto("/cuenta/seguridad");
    await expect(page).toHaveURL(/sesion-caducada/);

    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña").fill("Wrong-Synthetic-Password!");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page.locator(".auth-message[role='alert']")).toContainText(
      "Correo o contraseña incorrectos",
    );

    await page.goto("/cuenta/recuperar");
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByRole("button", { name: "Enviar enlace de recuperación" }).click();
    await expect(page.getByRole("status")).toContainText("Si existe una cuenta");
    await page.goto(await authLink(request, email, "type=recovery"));
    await page.getByLabel("Nueva contraseña", { exact: true }).fill(newPassword);
    await page.getByLabel("Repite la contraseña").fill(newPassword);
    await page.getByRole("button", { name: "Guardar contraseña" }).click();
    await expect(page).toHaveURL(/\/cuenta\?mensaje=contrasena-actualizada$/);
    await expect(page.getByRole("status")).toHaveText(
      "Contraseña actualizada correctamente. Inicia sesión con tu nueva contraseña.",
    );
    expect(
      (await page.context().cookies()).filter((cookie) =>
        cookie.name.startsWith("sb-"),
      ),
    ).toHaveLength(0);

    await page.goto("/cuenta/seguridad");
    await expect(page).toHaveURL(/\/cuenta\?mensaje=sesion-caducada/);
    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña").fill(oldPassword);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page.locator(".auth-message[role='alert']")).toHaveText(
      "Correo o contraseña incorrectos.",
    );

    await page.getByLabel("Correo electrónico").fill(email);
    await page.getByLabel("Contraseña").fill(newPassword);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page).toHaveURL(/\/cuenta\/seguridad/);

    await page.goto("/biblioteca");
    await expect(page.getByRole("heading", { name: /Mi biblioteca/ })).toBeVisible();
    await expect(page.locator(".local-badge")).toContainText("Colección remota privada");
  });
});
