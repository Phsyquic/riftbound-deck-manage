import {
  expect,
  test,
  type APIRequestContext,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import type { Backup, Deck } from "../../src/models/types";

type MailSearch = { messages?: Array<{ ID: string }> };
type MailMessage = { HTML?: string; Text?: string };

async function authLink(request: APIRequestContext, email: string) {
  let found = "";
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
          found =
            body
              .match(/https?:\/\/[^\s"'<>]+/g)
              ?.find((url) => url.includes("type=email"))
              ?.replace(/&amp;/g, "&") ?? "";
          if (found) return found;
        }
        return "";
      },
      { timeout: 15_000, intervals: [250, 500, 1_000] },
    )
    .not.toBe("");
  return found;
}

async function register(page: Page, request: APIRequestContext, email: string, password: string) {
  await page.goto("/cuenta");
  await page.getByRole("tab", { name: "Crear cuenta" }).click();
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Registrarme" }).click();
  await expect(page.getByRole("status")).toContainText("Revisa el correo local");
  await page.goto(await authLink(request, email));
}

async function logout(page: Page) {
  await page.goto("/cuenta/seguridad");
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/mensaje=sesion-cerrada/);
}

async function login(context: BrowserContext, email: string, password: string) {
  const page = await context.newPage();
  await page.goto("/cuenta");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL(/\/cuenta\/seguridad/);
  return page;
}

async function seedLocalDecks(page: Page, decks: Deck[]) {
  await page.route("**/__c05_seed", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><title>C05 seed</title>" }),
  );
  await page.goto("/__c05_seed");
  await page.evaluate(async (values) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("riftbound-deck-manager", 20);
      request.onupgradeneeded = () => {
        const created = request.result;
        const store = created.createObjectStore("decks", { keyPath: "id" });
        for (const key of ["name", "legend", "updatedAt"]) store.createIndex(key, key);
        created.createObjectStore("cards", { keyPath: "id" }).createIndex("name", "name");
        created.createObjectStore("meta", { keyPath: "key" });
        created.createObjectStore("images", { keyPath: "url" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("decks", "readwrite");
      for (const value of values) transaction.objectStore("decks").put(value);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  }, decks);
}

async function readLocalDecks(page: Page): Promise<Deck[]> {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("riftbound-deck-manager");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const decks = await new Promise<Deck[]>((resolve, reject) => {
      const request = database.transaction("decks", "readonly").objectStore("decks").getAll();
      request.onsuccess = () => resolve(request.result as Deck[]);
      request.onerror = () => reject(request.error);
    });
    database.close();
    return decks;
  });
}

test.describe("persistencia remota de mazos con Supabase local", () => {
  test("transfiere selectivamente la colección local sin modificarla ni repetirla", async ({
    page,
    request,
    browser,
  }) => {
    test.setTimeout(120_000);
    const status = (await (await request.get("/api/auth/status")).json()) as {
      configured: boolean;
    };
    test.skip(!status.configured, "requiere Supabase local y variables públicas");

    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const email = `c05-${suffix}@example.com`;
    const password = "Synthetic-C05-Password-1!";
    const localDecks: Deck[] = ["uno", "dos"].map((label, index) => ({
      id: `c05-${label}-${suffix}`,
      name: `C05 local ${label}`,
      legend: "Ahri",
      notes: `nota ${label}\ncon salto`,
      sourceText: `Legend\n1 Ahri\n\nMain Deck\n${index + 2} Charm`,
      createdAt: `2026-11-2${index}T10:00:00.000Z`,
      updatedAt: `2026-11-2${index + 1}T11:00:00.000Z`,
      entries: [
        {
          id: `c05-entry-${label}-${suffix}`,
          section: "main",
          quantity: index + 2,
          name: "Charm",
          cardId: "card-charm",
          original: `${index + 2} Charm\ntexto original`,
        },
      ],
    }));
    await seedLocalDecks(page, localDecks);
    await register(page, request, email, password);
    await page.goto("/datos");

    await expect(page.getByRole("heading", { name: "Transferir colección local a esta cuenta" })).toBeVisible();
    const first = page.locator(".transfer-item", { hasText: "C05 local uno" });
    const second = page.locator(".transfer-item", { hasText: "C05 local dos" });
    await expect(first.getByRole("checkbox")).toBeChecked();
    await second.getByRole("checkbox").uncheck();
    await page.getByRole("button", { name: "Transferir 1 mazos" }).click();
    await page.getByRole("button", { name: "Cancelar" }).click();

    const identity = (await (await page.context().request.get("/api/auth/status")).json()) as {
      userId: string;
    };
    const headers = { "X-Riftbound-User": identity.userId };
    expect((await (await page.context().request.get("/api/decks", { headers })).json()) as { decks: Deck[] })
      .toMatchObject({ decks: [] });

    await page.route("**/api/decks/import", (route) => route.abort("internetdisconnected"));
    await page.getByRole("button", { name: "Transferir 1 mazos" }).click();
    await page.getByRole("button", { name: "Importar 1 mazos" }).click();
    await expect(page.locator(".transfer-notice[role='alert']")).toContainText("No se pudo conectar");
    expect((await (await page.context().request.get("/api/decks", { headers })).json()) as { decks: Deck[] })
      .toMatchObject({ decks: [] });
    expect((await readLocalDecks(page)).sort((left, right) => left.id.localeCompare(right.id)))
      .toEqual([...localDecks].sort((left, right) => left.id.localeCompare(right.id)));
    await page.unroute("**/api/decks/import");

    await page.getByRole("button", { name: "Transferir 1 mazos" }).click();
    await page.getByRole("button", { name: "Importar 1 mazos" }).click();
    await expect(page.getByRole("status")).toContainText("1 mazos importados y 1 omitidos");

    const remote = (await (
      await page.context().request.get(`/api/decks/${encodeURIComponent(localDecks[0]!.id)}`, {
        headers,
      })
    ).json()) as { deck: Deck };
    expect({
      ...remote.deck,
      createdAt: new Date(remote.deck.createdAt).toISOString(),
      updatedAt: new Date(remote.deck.updatedAt).toISOString(),
    }).toEqual(localDecks[0]);
    expect((await readLocalDecks(page)).sort((left, right) => left.id.localeCompare(right.id)))
      .toEqual([...localDecks].sort((left, right) => left.id.localeCompare(right.id)));

    await page.reload();
    await expect(first.getByRole("checkbox")).toBeDisabled();
    await expect(first).toContainText("mismo identificador y contenido");

    const otherContext = await browser.newContext({ baseURL: "http://localhost:5173" });
    const otherPage = await login(otherContext, email, password);
    await otherPage.goto("/biblioteca");
    await expect(otherPage.getByRole("button", { name: "C05 local uno", exact: true })).toBeVisible();
    await expect(otherPage.getByText("C05 local dos")).toHaveCount(0);
    await otherPage.goto("/datos");
    await expect(otherPage.getByText("No hay mazos locales en este navegador")).toBeVisible();
    await otherContext.close();
  });

  test("CRUD, import/export, recarga, aislamiento por cuenta y otro contexto", async ({
    page,
    request,
    browser,
  }) => {
    test.setTimeout(150_000);
    const statusResponse = await request.get("/api/auth/status");
    const status = (await statusResponse.json()) as { configured: boolean };
    test.skip(!status.configured, "requiere Supabase local y variables públicas");

    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const password = "Synthetic-C03-Password-1!";
    const firstEmail = `c03-a-${suffix}@example.com`;
    const secondEmail = `c03-b-${suffix}@example.com`;

    await page.goto("/biblioteca");
    await page.getByRole("button", { name: "Crear manualmente" }).click();
    await page.locator(".section-main").getByRole("button", { name: "Añadir carta" }).click();
    await page.getByLabel("Nombre de carta").fill("Carta local sintética");
    await page.getByLabel("Nombre del mazo").fill("Local preservado");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Guardar mazo" }).click();
    await expect(page.getByRole("button", { name: "Local preservado", exact: true })).toBeVisible();

    await register(page, request, firstEmail, password);

    await page.route("**/api/auth/status", (route) =>
      route.abort("internetdisconnected"),
    );
    await page.goto("/biblioteca");
    await expect(page.locator(".notice.error[role='alert']")).toContainText(
      "No se pudo verificar la sesión",
    );
    await expect(page.getByText("Local preservado")).toHaveCount(0);
    await expect(page.locator(".local-badge")).not.toContainText(
      "Colección remota privada",
    );
    await expect(page.getByRole("button", { name: "Crear manualmente" })).toHaveCount(0);
    await page.unroute("**/api/auth/status");
    await page.getByRole("button", { name: "Reintentar verificación" }).click();
    await expect(page.locator(".local-badge")).toContainText(
      "Colección remota privada",
    );

    const sourceText = [
      "Legend",
      "1 Ahri, Nine-Tailed Fox",
      "",
      "Main Deck",
      "3 Charm",
      "2 Orb of Deception",
    ].join("\n");
    await page.goto("/importar");
    await expect(page.locator(".local-badge")).toContainText(
      "Colección remota privada",
    );
    await expect(page.getByText("Local preservado")).toHaveCount(0);
    await page.getByLabel("Decklist").fill(sourceText);
    await page.getByRole("button", { name: "Revisar importación" }).click();
    await page.getByLabel("Nombre del mazo").fill("C03 remoto");
    await page.getByLabel("Notas").fill("primera línea\nsegunda línea");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Guardar mazo" }).click();
    await expect(page).toHaveURL(/\/biblioteca/);
    await expect(page.getByRole("button", { name: "C03 remoto", exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: "C03 remoto", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "C03 remoto", exact: true }).click();
    await page.getByLabel("Notas").fill("primera línea\nsegunda línea\neditado en remoto");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Guardar mazo" }).click();
    await expect(page).toHaveURL(/\/biblioteca/);
    await page.goto("/datos");
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Exportar colección JSON" }).click();
    const download = await downloadPromise;
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    const backupBuffer = Buffer.concat(chunks);
    const backup = JSON.parse(backupBuffer.toString("utf8")) as Backup;
    const identityResponse = await page.context().request.get("/api/auth/status");
    const identity = (await identityResponse.json()) as { userId: string };
    const apiHeaders = {
      Origin: "http://localhost:5173",
      "X-Riftbound-User": identity.userId,
    };
    expect(backup.decks).toHaveLength(1);
    expect(backup.decks[0]).toMatchObject({
      name: "C03 remoto",
      notes: "primera línea\nsegunda línea\neditado en remoto",
      sourceText,
    });
    expect(backup.decks[0].entries.map(({ section, quantity, name }) => ({
      section,
      quantity,
      name,
    }))).toEqual([
      { section: "legend", quantity: 1, name: "Ahri, Nine-Tailed Fox" },
      { section: "main", quantity: 3, name: "Charm" },
      { section: "main", quantity: 2, name: "Orb of Deception" },
    ]);
    const apiDeck = await page.context().request.get(
      `/api/decks/${encodeURIComponent(backup.decks[0].id)}`,
      { headers: apiHeaders },
    );
    expect(apiDeck.ok()).toBe(true);
    expect((await apiDeck.json()) as { deck: unknown }).toMatchObject({
      deck: backup.decks[0],
    });

    const rejectedFirstId = `batch-first-${suffix}`;
    const rejectedSecondId = `batch-invalid-${suffix}`;
    const rejectedBatch = await page.context().request.post("/api/decks/import", {
      headers: apiHeaders,
      data: {
        decks: [
          { ...backup.decks[0], id: rejectedFirstId, name: "No parcial one" },
          {
            ...backup.decks[0],
            id: rejectedSecondId,
            name: "No parcial invalid",
            entries: backup.decks[0].entries.map((entry, index) =>
              index === 0 ? { ...entry, quantity: 0 } : entry,
            ),
          },
        ],
      },
    });
    expect(rejectedBatch.status()).toBe(422);
    expect(
      (await page.context().request.get(
        `/api/decks/${encodeURIComponent(rejectedFirstId)}`,
        { headers: apiHeaders },
      )).status(),
    ).toBe(404);

    await page.locator("input[type='file']").setInputFiles({
      name: "c03-backup.json",
      mimeType: "application/json",
      buffer: backupBuffer,
    });
    await page.getByRole("button", { name: "Importar 1 mazos" }).click();
    await expect(page.getByText("Colección importada")).toBeVisible();

    await page.goto("/biblioteca");
    await expect(page.locator(".deck-card")).toHaveCount(2);
    await page.getByLabel("Eliminar C03 remoto (importado)").click();
    await page.getByRole("button", { name: "Eliminar mazo" }).click();
    await expect(page.locator(".deck-card")).toHaveCount(1);
    await page.getByLabel("Duplicar C03 remoto").click();
    await expect(page.locator(".deck-card")).toHaveCount(2);
    await page.getByLabel("Eliminar C03 remoto", { exact: true }).click();
    await page.getByRole("button", { name: "Eliminar mazo" }).click();
    await expect(page.locator(".deck-card")).toHaveCount(1);

    await page.getByRole("button", { name: "C03 remoto (copia)", exact: true }).click();
    await page.getByLabel("Nombre del mazo").fill("No debe guardarse");
    await page.getByRole("checkbox").check();
    await page.route("**/api/decks", async (route) => {
      if (route.request().method() === "POST") await route.abort("internetdisconnected");
      else await route.continue();
    });
    await page.getByRole("button", { name: "Guardar mazo" }).click();
    await expect(page.locator(".notice.error[role='alert']")).toContainText(
      "No se pudo conectar",
    );
    await page.unroute("**/api/decks");
    await page.getByRole("button", { name: "Cancelar" }).click();
    await page.getByRole("button", { name: "Descartar cambios" }).click();
    await expect(page).toHaveURL(/\/biblioteca/);
    await expect(page.getByRole("button", { name: "C03 remoto (copia)", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "No debe guardarse", exact: true })).toHaveCount(0);

    await logout(page);
    await page.goto("/biblioteca");
    await expect(page.getByText("Guardada en este navegador")).toBeVisible();
    await expect(page.getByText("C03 remoto (copia)")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Local preservado", exact: true })).toBeVisible();

    await register(page, request, secondEmail, password);
    await page.goto("/biblioteca");
    await expect(page.getByText("C03 remoto (copia)")).toHaveCount(0);
    await expect(page.getByText("Local preservado")).toHaveCount(0);
    const switchedIdentity = (await (
      await page.context().request.get("/api/auth/status")
    ).json()) as { userId: string };
    expect(switchedIdentity.userId).not.toBe(identity.userId);
    const staleWrite = await page.context().request.post("/api/decks", {
      headers: {
        Origin: "http://localhost:5173",
        "X-Riftbound-User": identity.userId,
      },
      data: { deck: { ...backup.decks[0], id: `stale-account-${suffix}` } },
    });
    expect(staleWrite.status()).toBe(401);
    const secondCollection = await page.context().request.get("/api/decks", {
      headers: { "X-Riftbound-User": switchedIdentity.userId },
    });
    expect((await secondCollection.json()) as { decks: unknown[] }).toMatchObject({
      decks: [],
    });
    await logout(page);

    const secondContext = await browser.newContext({ baseURL: "http://localhost:5173" });
    const secondPage = await login(secondContext, firstEmail, password);
    await secondPage.goto("/biblioteca");
    await expect(
      secondPage.getByRole("button", { name: "C03 remoto (copia)", exact: true }),
    ).toBeVisible();
    await secondContext.close();
  });

  test("rechaza el API remoto sin sesión", async ({ request }) => {
    const statusResponse = await request.get("/api/auth/status");
    const status = (await statusResponse.json()) as { configured: boolean };
    test.skip(!status.configured, "requiere Supabase local y variables públicas");
    const response = await request.get("/api/decks");
    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toContain("no-store");
  });

  test("protege escrituras con origen y tipo de contenido estrictos", async ({
    page,
    request,
  }) => {
    const statusResponse = await request.get("/api/auth/status");
    const status = (await statusResponse.json()) as { configured: boolean };
    test.skip(!status.configured, "requiere Supabase local y variables publicas");

    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    await register(page, request, `c04-csrf-${suffix}@example.com`, "Synthetic-C04-Password-1!");
    const identity = (await (await page.context().request.get("/api/auth/status")).json()) as {
      userId: string;
    };
    const crossSite = await page.context().request.post("/api/decks", {
      headers: {
        Origin: "https://attacker.invalid",
        "Content-Type": "text/plain",
        "X-Riftbound-User": identity.userId,
      },
      data: "{}",
    });
    expect(crossSite.status()).toBe(403);
    const crossSiteImport = await page.context().request.post("/api/decks/import", {
      headers: {
        Origin: "https://attacker.invalid",
        "X-Riftbound-User": identity.userId,
      },
      data: { decks: [] },
    });
    expect(crossSiteImport.status()).toBe(403);
    const crossSiteDelete = await page.context().request.delete("/api/decks/forged", {
      headers: {
        Origin: "https://attacker.invalid",
        "X-Riftbound-User": identity.userId,
      },
    });
    expect(crossSiteDelete.status()).toBe(403);

    const wrongType = await page.context().request.post("/api/decks", {
      headers: {
        Origin: "http://localhost:5173",
        "Content-Type": "text/plain",
        "X-Riftbound-User": identity.userId,
      },
      data: "{}",
    });
    expect(wrongType.status()).toBe(415);

    const oversized = await page.context().request.post("/api/decks", {
      headers: {
        Origin: "http://localhost:5173",
        "X-Riftbound-User": identity.userId,
      },
      data: {
        deck: {
          id: `oversized-${suffix}`,
          name: "Oversized",
          legend: "",
          notes: "",
          sourceText: "x".repeat(1024 * 1024 + 1),
          createdAt: "2026-11-25T00:00:00.000Z",
          updatedAt: "2026-11-25T00:00:00.000Z",
          entries: [],
        },
      },
    });
    expect(oversized.status()).toBe(422);
  });
});
