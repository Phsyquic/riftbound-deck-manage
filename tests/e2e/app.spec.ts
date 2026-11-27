import { test, expect } from "@playwright/test";
import {
  jarvanDecklist,
  jarvanExpected,
  jarvanSplitDecklist,
} from "../fixtures/jarvan-deck";
const catalog = {
  cards: [
    {
      oracle_id: "legend",
      name: "Jinx, Loose Cannon",
      cleanName: "Jinx, Loose Cannon",
      type: "Legend",
      domains: ["Fury", "Chaos"],
    },
    {
      oracle_id: "champion",
      name: "Jinx, Demolitionist",
      cleanName: "Jinx, Demolitionist",
      type: "Unit",
      supertype: "Champion",
      domains: ["Fury"],
    },
    {
      oracle_id: "spell",
      name: "Get Excited!",
      cleanName: "Get Excited!",
      type: "Spell",
      domains: ["Fury"],
    },
    {
      oracle_id: "rune",
      name: "Fury Rune",
      cleanName: "Fury Rune",
      type: "Rune",
      domains: ["Fury"],
    },
  ],
};

for (const format of ["Markdown", "líneas separadas"]) {
  test(`importa la lista completa de Jarvan (${format}) y revisa solo el nombre dudoso`, async ({
    page,
  }) => {
    const cards = jarvanExpected
      .map(([section, , name], i) => ({
        oracle_id: String(i),
        name: name.replace("Jarvaniv", "Jarvan IV"),
        cleanName: name.replace("Jarvaniv", "Jarvan IV"),
        domains: [],
        type:
          section === "legend"
            ? "Legend"
            : section === "runes"
              ? "Rune"
              : section === "battlefields"
                ? "Battlefield"
                : "Unit",
      }))
      .filter(
        (card, i, all) => all.findIndex((c) => c.name === card.name) === i,
      );
    await page.route("**/api/catalog", (route) =>
      route.fulfill({ json: { cards } }),
    );
    await page.goto("/");
    await page
      .getByRole("button", { name: "Descargar catálogo", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText("Catálogo descargado");
    await page
      .getByRole("button", { name: "Importar mazo", exact: true })
      .click();
    if (format === "líneas separadas") {
      // Exercise a real browser paste, including the clipboard's line breaks.
      await page
        .context()
        .grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.evaluate(
        (text) => navigator.clipboard.writeText(text),
        jarvanSplitDecklist,
      );
      await page.getByLabel("Decklist", { exact: true }).focus();
      await page.keyboard.press("Control+V");
      await expect(page.getByLabel("Decklist", { exact: true })).toHaveValue(
        jarvanSplitDecklist,
      );
    } else {
      await page.getByLabel("Decklist", { exact: true }).fill(jarvanDecklist);
    }
    await page.getByRole("button", { name: "Revisar importación" }).click();
    await expect(page.locator(".entry")).toHaveCount(32);
    await expect(page.locator(".entry.unresolved")).toHaveCount(1);
    for (const [section, count] of [
      ["legend", 1],
      ["champion", 0],
      ["main", 40],
      ["runes", 12],
      ["battlefields", 3],
      ["sideboard", 10],
    ] as const) {
      await expect(page.locator(`.section-${section} .count`)).toHaveText(
        String(count),
      );
    }
    await expect(
      page.locator('.section-legend input[aria-label="Nombre de carta"]'),
    ).toHaveValue("Jarvaniv, Exemplar of Demacia");
    await expect(
      page.locator('.section-main input[aria-label="Nombre de carta"]'),
    ).toHaveCount(19);
    await expect(
      page.locator('.section-runes input[type="number"]').first(),
    ).toHaveValue("8");
    await expect(
      page.locator('.section-runes input[type="number"]').last(),
    ).toHaveValue("4");
    await page.getByLabel("Nombre del mazo").fill("Jarvan Demacia");
    await expect(
      page.getByRole("button", { name: "Guardar mazo", exact: true }),
    ).toBeDisabled();
    await page
      .getByRole("button", {
        name: "Jarvan IV, Exemplar of Demacia",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: "Guardar mazo", exact: true })
      .click();
    await expect(page).toHaveURL(/\/biblioteca$/);
    await page.reload();
    await page
      .getByRole("button", { name: "Jarvan Demacia", exact: true })
      .click();
    await expect(page.locator(".entry")).toHaveCount(32);
    await expect(page.locator(".entry.unresolved")).toHaveCount(0);
    await expect(page.locator(".section-main .count")).toHaveText("40");
    await expect(page.locator(".section-legend .original")).toContainText(
      format === "Markdown"
        ? "**1x**Jarvaniv, Exemplar of Demacia"
        : "1x\nJarvaniv, Exemplar of Demacia",
    );
  });
}
test("importa, exige revisión, persiste, edita, duplica, exporta, restaura y elimina", async ({
  page,
}) => {
  await page.route("**/api/catalog", (route) =>
    route.fulfill({ json: catalog }),
  );
  await page.goto("/");
  await page
    .getByRole("button", { name: "Descargar catálogo", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Catálogo descargado");
  await page
    .getByRole("button", { name: "Importar mazo", exact: true })
    .click();
  await page
    .getByLabel("Decklist", { exact: true })
    .fill(
      "Legend\n1 Jinx, Loose Cannon\nChampion\n1 Jinx, Demolitionist\nMain Deck\n3 Get Exc1ted!\nRune Pool\n12 Fury Rune",
    );
  await page.getByRole("button", { name: "Revisar importación" }).click();
  await page.getByLabel("Nombre del mazo").fill("Jinx Test");
  await expect(
    page.getByRole("button", { name: "Guardar mazo", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Get Excited!", exact: true }).click();
  await page.screenshot({
    path: "test-results/editor-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    (await page
      .getByLabel("Nombre de carta", { exact: true })
      .first()
      .boundingBox())!.width,
  ).toBeGreaterThan(180);
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  await page.screenshot({
    path: "test-results/editor-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Guardar mazo", exact: true }).click();
  await expect(page).toHaveURL(/\/biblioteca$/);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Jinx Test", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Jinx Test", exact: true }).click();
  await page.getByLabel("Notas", { exact: true }).fill("Versión revisada");
  await page.getByRole("button", { name: "Guardar mazo", exact: true }).click();
  await page
    .getByRole("button", { name: "Duplicar Jinx Test", exact: true })
    .click();
  await expect(page.locator("article")).toHaveCount(2);
  await page.getByLabel("Buscar mazos").fill("copia");
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByLabel("Buscar mazos").fill("");
  const textDownload = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Exportar Jinx Test", exact: true })
    .click();
  expect((await textDownload).suggestedFilename()).toBe("Jinx Test.txt");
  await page
    .getByRole("button", { name: "Datos y copias", exact: true })
    .click();
  const backupDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar colección JSON" }).click();
  const backupFile = await (await backupDownload).path();
  await page
    .locator('input[type=file][accept="application/json,.json"]')
    .setInputFiles(backupFile!);
  await page
    .getByRole("button", { name: "Importar 2 mazos", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Colección importada");
  await page.getByRole("button", { name: /Mi biblioteca/ }).click();
  await expect(page.locator("article")).toHaveCount(4);
  await page
    .getByRole("button", { name: "Eliminar Jinx Test", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Eliminar mazo", exact: true })
    .click();
  await expect(page.locator("article")).toHaveCount(3);
  await page.screenshot({
    path: "test-results/library-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  await page.screenshot({
    path: "test-results/library-mobile.png",
    fullPage: true,
  });
});

test("valida el nombre del mazo al guardar sin deshabilitar el botón", async ({
  page,
}) => {
  await page.route("**/api/catalog", (route) =>
    route.fulfill({ json: catalog }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Descargar catálogo", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Catálogo descargado");
  await page.getByRole("button", { name: "Importar mazo", exact: true }).click();
  await page.getByLabel("Decklist", { exact: true }).fill(
    "Legend\n1 Jinx, Loose Cannon",
  );
  await page.getByRole("button", { name: "Revisar importación" }).click();
  const save = page.getByRole("button", { name: "Guardar mazo", exact: true });
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page.getByText("Introduce un nombre para el mazo", { exact: true })).toBeVisible();
  const name = page.getByLabel("Nombre del mazo");
  await expect(name).toBeFocused();
  await expect(name).toHaveCSS("border-color", "rgb(233, 112, 112)");
  await name.fill("Mazo válido");
  await expect(page.getByText("Introduce un nombre para el mazo", { exact: true })).toHaveCount(0);
});
test("OCR real funciona sin ninguna petición externa", async ({
  page,
  request,
}) => {
  const external: string[] = [];
  const ocrResources = new Set<string>();
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (!url.hostname.match(/^(localhost|127\.0\.0\.1)$/)) {
      external.push(route.request().url());
      return route.abort();
    }
    if (url.pathname.startsWith("/ocr/")) ocrResources.add(url.pathname);
    return route.continue();
  });
  // B03: exercise the production App Router entry directly. OCR resources must
  // remain origin-rooted instead of resolving below the current route.
  await page.goto("/importar");
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1000;
    canvas.height = 400;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 1000, 400);
    ctx.fillStyle = "black";
    ctx.font = "40px Arial";
    ["Main Deck", "3 Get Excited!", "Rune Pool", "12 Fury Rune"].forEach(
      (line, i) => ctx.fillText(line, 40, 65 + i * 75),
    );
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.getByRole("button", { name: "Subir imagen", exact: true }).click();
  await page
    .locator('input[type=file][accept="image/png,image/jpeg,image/webp"]')
    .setInputFiles({
      name: "decklist.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
  await expect(page.locator("#decklist")).toHaveValue(/Get Excited!/, {
    timeout: 60_000,
  });
  expect(external).toEqual([]);
  expect([...ocrResources]).toEqual(
    expect.arrayContaining([
      "/ocr/worker.min.js",
      "/ocr/eng.traineddata.gz",
    ]),
  );
  // The core is fetched from inside the worker and is not exposed to page.route
  // in every browser. Verify that Next production serves the local WASM too.
  const core = await request.get("/ocr/tesseract-core-simd.wasm");
  expect(core.status()).toBe(200);
  expect((await core.body()).byteLength).toBeGreaterThan(1_000_000);
  await page.getByRole("button", { name: "Revisar importación" }).click();
  await page.getByLabel("Nombre del mazo").fill("OCR sin catálogo");
  await expect(
    page.getByRole("button", { name: "Guardar mazo", exact: true }),
  ).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Guardar mazo", exact: true }).click();
  await expect(page).toHaveURL(/\/biblioteca$/);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "OCR sin catálogo", exact: true }),
  ).toBeVisible();
});
test("error del catálogo es recuperable y la vista inicial se adapta a móvil", async ({
  page,
}) => {
  await page.route("**/api/catalog", (route) =>
    route.fulfill({ status: 503, body: "unavailable" }),
  );
  await page.goto("/");
  await page
    .getByRole("button", { name: "Descargar catálogo", exact: true })
    .click();
  // Next.js has its own route announcement alert outside the application's main.
  await expect(page.getByRole("main").getByRole("alert")).toContainText("503");
  await page.screenshot({
    path: "test-results/empty-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
});
