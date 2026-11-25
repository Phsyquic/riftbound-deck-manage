import { expect, test, type Page } from "@playwright/test";

const routedDeck = {
  id: "route-deck",
  name: "Mazo con ruta",
  legend: "",
  notes: "Datos sintéticos",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  sourceText: "1 Carta de ruta",
  entries: [
    {
      id: "route-entry",
      name: "Carta de ruta",
      quantity: 1,
      section: "main",
      original: "1 Carta de ruta",
    },
  ],
};

async function seedDeck(page: Page) {
  await page.goto("/biblioteca");
  await expect
    .poll(() =>
      page.evaluate(async () =>
        (await indexedDB.databases()).some(
          (database) => database.name === "riftbound-deck-manager",
        ),
      ),
    )
    .toBe(true);
  await page.evaluate(async (deck) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("riftbound-deck-manager");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("decks", "readwrite");
      transaction.objectStore("decks").put(deck);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  }, routedDeck);
  await page.reload();
  await expect(
    page.getByRole("button", { name: routedDeck.name, exact: true }),
  ).toBeVisible();
}

test("expone rutas directas para biblioteca, importación y creación manual", async ({
  page,
}) => {
  await page.goto("/biblioteca");
  await expect(page).toHaveURL(/\/biblioteca$/);
  await expect(
    page.getByRole("heading", { name: "Mi biblioteca." }),
  ).toBeVisible();

  await page.goto("/importar");
  await expect(
    page.getByRole("heading", { name: "Importar decklist." }),
  ).toBeVisible();

  await page.goto("/mazos/nuevo");
  await expect(
    page.getByRole("heading", { name: "Revisar mazo." }),
  ).toBeVisible();
  await expect(page.getByLabel("Nombre del mazo")).toBeVisible();
});

test("abre y recarga detalle y edición por identificador y resuelve ids inexistentes", async ({
  page,
}) => {
  await seedDeck(page);

  await page.goto("/mazos/route-deck");
  await expect(
    page.getByRole("heading", { name: "Mazo con ruta." }),
  ).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/\/mazos\/route-deck$/);
  await expect(page.getByText("Datos sintéticos", { exact: true })).toBeVisible();

  await page.goto("/mazos/route-deck/editar");
  await expect(page.getByLabel("Notas", { exact: true })).toHaveValue(
    "Datos sintéticos",
  );
  await page.reload();
  await expect(page).toHaveURL(/\/mazos\/route-deck\/editar$/);
  await expect(page.getByLabel("Nombre del mazo")).toHaveValue("Mazo con ruta");

  await page.goto("/mazos/no-existe");
  await expect(
    page.getByRole("heading", {
      name: "Este mazo no existe en este navegador",
    }),
  ).toBeVisible();
  await expect(page.getByText("Cargando mazo", { exact: false })).toHaveCount(0);
});

test("Atrás y Adelante conservan las rutas dinámicas", async ({ page }) => {
  await seedDeck(page);
  await page.getByRole("button", { name: "Ver mazo Mazo con ruta" }).click();
  await expect(page).toHaveURL(/\/mazos\/route-deck$/);
  await page.getByRole("button", { name: "Editar mazo" }).click();
  await expect(page).toHaveURL(/\/mazos\/route-deck\/editar$/);

  page.once("dialog", (dialog) => dialog.accept());
  await page.goBack();
  await expect(page).toHaveURL(/\/mazos\/route-deck$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/mazos\/route-deck\/editar$/);
  await expect(page.getByLabel("Nombre del mazo")).toHaveValue("Mazo con ruta");
});

test("cancelar Atrás conserva la edición sin guardar", async ({ page }) => {
  await seedDeck(page);
  await page.goto("/mazos/route-deck/editar");
  await page.getByLabel("Notas", { exact: true }).fill("Cambio no guardado");

  page.once("dialog", (dialog) => dialog.dismiss());
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL(/\/mazos\/route-deck\/editar$/);
  await expect(page.getByLabel("Notas", { exact: true })).toHaveValue(
    "Cambio no guardado",
  );
});

test("un error de IndexedDB no se presenta como mazo inexistente", async ({
  page,
}) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException("IndexedDB bloqueada para la prueba", "SecurityError");
    };
  });
  await page.goto("/mazos/route-deck");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "No se pudo abrir IndexedDB",
  );
  await expect(
    page.getByRole("heading", {
      name: "Este mazo no existe en este navegador",
    }),
  ).toHaveCount(0);
});
