import { afterEach, expect, it, vi } from "vitest";
import Dexie from "dexie";
import { db, DeckDatabase } from "../src/services/database";
import { loadCachedCardImage, loadCardImage } from "../src/services/images";
import { decodeCatalog, refreshCatalog } from "../src/services/catalog";
import { emptyDeck } from "../src/services/decks";

afterEach(async () => {
  vi.unstubAllGlobals();
  await db.images.clear();
  await db.cards.clear();
  await db.meta.clear();
});
it("conserva URLs seguras e identificadores de impresión en el catálogo", () => {
  const raw = {
    oracle_id: "a",
    name: "A",
    cleanName: "A",
    type: "Unit",
    domains: [],
    printing_id: "print-a",
    imgUrl: "https://images.example/a.png",
  };
  expect(decodeCatalog({ cards: [raw] })[0]).toMatchObject({
    imageUrl: raw.imgUrl,
    printingId: "print-a",
  });
  expect(
    decodeCatalog({ cards: [{ ...raw, imgUrl: "javascript:alert(1)" }] })[0]
      .imageUrl,
  ).toBeUndefined();
});
it("permite actualizar catálogos antiguos con imágenes una sola vez dentro de las 24 horas", async () => {
  await db.meta.put({
    key: "catalog",
    count: 1,
    updatedAt: new Date().toISOString(),
  });
  const fetcher = vi
    .fn()
    .mockResolvedValue(
      new Response(
        JSON.stringify({
          cards: [
            {
              oracle_id: "a",
              name: "A",
              cleanName: "A",
              type: "Unit",
              domains: [],
            },
          ],
        }),
      ),
    );
  vi.stubGlobal("fetch", fetcher);
  await expect(refreshCatalog({ includeImages: true })).resolves.toBe(1);
  expect((await db.meta.get("catalog"))?.imageVersion).toBe(1);
  await expect(refreshCatalog({ includeImages: true })).rejects.toThrow(
    "24 horas",
  );
  expect(fetcher).toHaveBeenCalledOnce();
});
it("comparte descargas concurrentes y reutiliza el blob guardado sin red", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValue(
      new Response(new Blob(["image"], { type: "image/png" })),
    );
  vi.stubGlobal("fetch", fetcher);
  const [one, two] = await Promise.all([
    loadCardImage("https://images.example/one.png"),
    loadCardImage("https://images.example/one.png"),
  ]);
  expect(one.cached && two.cached).toBe(true);
  expect(fetcher).toHaveBeenCalledOnce();
  fetcher.mockRejectedValue(new Error("offline"));
  expect((await loadCardImage("https://images.example/one.png")).cached).toBe(
    true,
  );
  expect(fetcher).toHaveBeenCalledOnce();
});
it("las miniaturas pueden consultar solo IndexedDB sin iniciar una descarga", async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  const url = "https://images.example/cached.png";
  expect(await loadCachedCardImage(url)).toBeUndefined();
  await db.images.put({ url, blob: new Blob(["image"], { type: "image/png" }) });
  expect((await loadCachedCardImage(url))?.cached).toBe(true);
  expect(fetcher).not.toHaveBeenCalled();
});
it("invalida una entrada corrupta y la recupera con una descarga nueva", async () => {
  const url = "https://images.example/corrupt.png";
  await db.images.put({ url, blob: new Blob(["not an image"], { type: "text/plain" }) });
  const fetcher = vi.fn().mockResolvedValue(
    new Response(new Blob(["image"], { type: "image/png" })),
  );
  vi.stubGlobal("fetch", fetcher);
  await expect(loadCardImage(url)).resolves.toMatchObject({ cached: true });
  expect(fetcher).toHaveBeenCalledOnce();
  expect((await db.images.get(url))?.blob.type).toBe("image/png");
});
it("reintenta errores transitorios sin duplicar la solicitud compartida", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response("busy", { status: 503 }))
    .mockResolvedValue(new Response(new Blob(["image"], { type: "image/png" })));
  vi.stubGlobal("fetch", fetcher);
  const url = "https://images.example/retry.png";
  await Promise.all([loadCardImage(url), loadCardImage(url)]);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
it("no reintenta un error HTTP permanente", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response("missing", { status: 404 }));
  vi.stubGlobal("fetch", fetcher);
  await expect(loadCardImage("https://images.example/missing.png")).rejects.toThrow("404");
  expect(fetcher).toHaveBeenCalledOnce();
});
it("usa la URL normal devuelta por RiftHunt y guarda el resultado", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          images: { normal: "https://images.rifthunt.com/sample.webp" },
        }),
      ),
    )
    .mockResolvedValueOnce(
      new Response(new Blob(["image"], { type: "image/webp" })),
    );
  vi.stubGlobal("fetch", fetcher);
  await loadCardImage("https://source.example/original.png", "printing-a");
  expect(fetcher.mock.calls[0][0]).toBe(
    "/api/catalog/cards/printing-a",
  );
  expect(fetcher.mock.calls[1][0]).toBe(
    "https://images.rifthunt.com/sample.webp",
  );
  expect(await db.images.count()).toBe(1);
});
it("no almacena respuestas HTTP fallidas ni contenido que no es una imagen", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response("bad", { status: 404 }))
    .mockResolvedValueOnce(
      new Response("<html/>", { headers: { "Content-Type": "text/html" } }),
    );
  vi.stubGlobal("fetch", fetcher);
  await expect(loadCardImage("https://images.example/404.png")).rejects.toThrow(
    "404",
  );
  await expect(
    loadCardImage("https://images.example/html.png"),
  ).rejects.toThrow("Imagen no válida");
  expect(await db.images.count()).toBe(0);
});
it("migra la base v1 sin perder mazos ni catálogo", async () => {
  const name = `migration-${crypto.randomUUID()}`;
  const old = new Dexie(name);
  old
    .version(1)
    .stores({
      decks: "id, name, legend, updatedAt",
      cards: "id, name",
      meta: "key",
    });
  const deck = { ...emptyDeck(), name: "Mazo anterior" };
  await old.table("decks").put(deck);
  await old.table("cards").put({ id: "old", name: "Carta anterior" });
  old.close();
  const upgraded = new DeckDatabase(name);
  try {
    expect(await upgraded.decks.get(deck.id)).toEqual(deck);
    expect((await upgraded.cards.get("old"))?.name).toBe("Carta anterior");
    expect(await upgraded.images.count()).toBe(0);
  } finally {
    await upgraded.delete();
  }
});
