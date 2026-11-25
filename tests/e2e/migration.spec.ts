import { test, expect, type Page } from "@playwright/test";

function browserErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("sirve la shell y crea un mazo manual que persiste sin errores de hidratación", async ({ page, request }) => {
  const errors = browserErrors(page);
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('<html lang="es">');
  expect(html).toContain("Riftbound Deck Manager");
  expect(html).toContain("/_next/");

  await page.goto("/");
  await page.getByRole("button", { name: "Crear manualmente", exact: true }).click();
  await page.locator(".section-main").getByRole("button", { name: "Añadir carta" }).click();
  await page.getByLabel("Nombre de carta", { exact: true }).fill("Carta manual B01");
  await page.getByLabel("Nombre del mazo").fill("Mazo manual B01");
  await page.getByLabel("Notas", { exact: true }).fill("Persistencia de la migración");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Guardar mazo", exact: true }).click();
  await expect(page.getByRole("button", { name: "Mazo manual B01", exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Mazo manual B01", exact: true }).click();
  await expect(page.getByLabel("Nombre de carta", { exact: true })).toHaveValue("Carta manual B01");
  await expect(page.getByLabel("Notas", { exact: true })).toHaveValue("Persistencia de la migración");
  expect(errors).toEqual([]);
});

test("abre una base Vite preexistente sin cambiar mazos ni catálogo", async ({ page }) => {
  const errors = browserErrors(page);
  // A synthetic same-origin document seeds the old native IndexedDB schema
  // before any application code runs, inside Playwright's temporary profile.
  await page.route("**/__b01_seed", (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Seed</title>" }));
  await page.goto("/__b01_seed");
  const previous = await page.evaluate(async () => {
    const deck = {
      id: "vite-existing", name: "Mazo anterior Vite", legend: "", notes: "Conservar sin cambios",
      createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-02T00:00:00.000Z", sourceText: "3 Call to Glory",
      entries: [{ id: "entry", name: "Call to Glory", quantity: 3, section: "main", original: "3 Call to Glory", cardId: "card" }],
    };
    const card = { id: "card", name: "Call to Glory", aliases: ["Call to Glory"], type: "Spell", supertype: "", domains: ["Order"], text: "Carta previa" };
    const meta = { key: "catalog", count: 1, updatedAt: "2026-01-02T00:00:00.000Z", imageVersion: 1 };
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      // Dexie version 2 maps to IndexedDB version 20.
      const request = indexedDB.open("riftbound-deck-manager", 20);
      request.onupgradeneeded = () => {
        const db = request.result;
        const decks = db.createObjectStore("decks", { keyPath: "id" });
        for (const key of ["name", "legend", "updatedAt"]) decks.createIndex(key, key);
        db.createObjectStore("cards", { keyPath: "id" }).createIndex("name", "name");
        db.createObjectStore("meta", { keyPath: "key" });
        db.createObjectStore("images", { keyPath: "url" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(["decks", "cards", "meta"], "readwrite");
      tx.objectStore("decks").put(deck);
      tx.objectStore("cards").put(card);
      tx.objectStore("meta").put(meta);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    database.close();
    return { decks: [deck], cards: [card], meta: [meta], images: [] };
  });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Mazo anterior Vite", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Mazo anterior Vite", exact: true })).toBeVisible();
  const current = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("riftbound-deck-manager");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const result: Record<string, unknown[]> = {};
    const tx = database.transaction(["decks", "cards", "meta", "images"], "readonly");
    await Promise.all(["decks", "cards", "meta", "images"].map((table) => new Promise<void>((resolve, reject) => {
      const request = tx.objectStore(table).getAll();
      request.onsuccess = () => { result[table] = request.result; resolve(); };
      request.onerror = () => reject(request.error);
    })));
    const version = database.version;
    database.close();
    return { version, result };
  });
  expect(current.version).toBe(20);
  expect(current.result).toEqual(previous);
  expect(errors).toEqual([]);
});
