import { test, expect } from "@playwright/test";

test("vista visual, ampliación, lista escrita, copia y caché offline sin modificar el mazo", async ({
  page,
}) => {
  await page.goto("/");
  // The browser-only application loads after the Next.js shell. Do not open
  // an empty database from the fixture before Dexie has created its schema.
  await expect.poll(() => page.evaluate(async () =>
    (await indexedDB.databases()).find((db) => db.name === "riftbound-deck-manager")?.version,
  )).toBe(20);
  const image = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 300;
    canvas.height = 420;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#304b62";
    ctx.fillRect(0, 0, 300, 420);
    ctx.fillStyle = "#e8cc84";
    ctx.font = "28px sans-serif";
    ctx.fillText("Call to Glory", 35, 180);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  let imageRequests = 0;
  await page.route("https://images.example/card.png", (route) => {
    imageRequests++;
    return route.fulfill({
      contentType: "image/png",
      body: Buffer.from(image, "base64"),
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });
  const deck = {
    id: "view-deck",
    name: "Demacia visual",
    legend: "",
    notes: "Mi lista de pruebas",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    sourceText: "",
    entries: [
      {
        id: "one",
        name: "Call to Glory",
        quantity: 3,
        section: "main",
        original: "3 Call to Glory",
        cardId: "card",
      },
      {
        id: "two",
        name: "Carta pendiente",
        quantity: 2,
        section: "sideboard",
        original: "2 Carta pendiente",
      },
    ],
  };
  await page.evaluate(async (deck) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("riftbound-deck-manager");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(["decks", "cards", "meta"], "readwrite");
      tx.objectStore("decks").put(deck);
      tx.objectStore("cards").put({
        id: "card",
        name: "Call to Glory",
        aliases: ["Call to Glory"],
        type: "Spell",
        supertype: "",
        domains: ["Order"],
        text: "Texto de carta",
        imageUrl: "https://images.example/card.png",
      });
      tx.objectStore("meta").put({
        key: "catalog",
        count: 1,
        updatedAt: new Date().toISOString(),
        imageVersion: 1,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    database.close();
  }, deck);
  await page.reload();
  await page
    .getByRole("button", { name: "Ver mazo Demacia visual", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Vista visual", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".visual-card")).toHaveCount(2);
  await expect(page.locator(".section-main .quantity-badge")).toHaveText("3×");
  await expect(page.locator(".section-sideboard")).toContainText(
    "Carta sin reconocer",
  );
  // A previous run may leave a cached blob, but thumbnails must not download it.
  expect(imageRequests).toBe(0);
  await page
    .getByRole("button", {
      name: "Vista previa de Call to Glory, 3 copias",
      exact: true,
    })
    .hover();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await expect
    .poll(() =>
      page
        .getByAltText("Call to Glory", { exact: true })
        .evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
    )
    .toBe(true);
  await page
    .getByRole("button", {
      name: "Vista previa de Call to Glory, 3 copias",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Vista previa de Call to Glory, 3 copias",
      exact: true,
    }),
  ).toHaveAttribute("aria-expanded", "false");
  await page
    .getByRole("button", { name: "Abrir detalles de Call to Glory", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Texto de carta");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Guardar imágenes sin conexión", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Imágenes guardadas: 1 de 1",
  );
  await page
    .getByRole("button", { name: "Lista escrita", exact: true })
    .click();
  await expect(page.getByLabel("Decklist escrita")).toContainText(
    "Main Deck3×Call to Glory",
  );
  await expect(page.getByLabel("Decklist escrita")).toContainText(
    "Sideboard2×Carta pendiente",
  );
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copiar lista", exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "3 Call to Glory",
  );
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Descargar TXT", exact: true })
    .click();
  expect((await download).suggestedFilename()).toBe("Demacia visual.txt");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await page.getByRole("button", { name: "Vista visual", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await page.screenshot({
    path: "test-results/viewer-mobile.png",
    fullPage: true,
  });
  await page.route("https://**/*", (route) => route.abort());
  await page.reload();
  await expect(page).toHaveURL(/\/mazos\/view-deck$/);
  await expect(
    page.getByRole("button", { name: "Vista visual", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", {
      name: "Vista previa de Call to Glory, 3 copias",
      exact: true,
    })
    .scrollIntoViewIfNeeded();
  await page
    .getByRole("button", {
      name: "Vista previa de Call to Glory, 3 copias",
      exact: true,
    })
    .click();
  await expect
    .poll(() =>
      page
        .getByAltText("Call to Glory", { exact: true })
        .evaluate(
          (el: HTMLImageElement) =>
            el.src.startsWith("blob:") && el.complete && el.naturalWidth > 0,
        ),
    )
    .toBe(true);
  expect(imageRequests).toBe(1);
  await page
    .getByRole("button", { name: "Volver a biblioteca", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const saved = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open("riftbound-deck-manager");
      request.onsuccess = () => resolve(request.result);
    });
    const result = await new Promise((resolve) => {
      const request = database
        .transaction("decks")
        .objectStore("decks")
        .get("view-deck");
      request.onsuccess = () => resolve(request.result);
    });
    database.close();
    return result;
  });
  expect(saved).toEqual(deck);
});
