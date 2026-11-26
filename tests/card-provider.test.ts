import { afterEach, describe, expect, it, vi } from "vitest";
import { isCardProviderEnabled } from "../src/config/card-provider";
import { onlineArtworkFallback } from "../src/components/CardArtwork";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("desactivación del proveedor de cartas", () => {
  it("conserva el comportamiento actual por defecto y falla cerrado ante valores desconocidos", () => {
    expect(isCardProviderEnabled(undefined)).toBe(true);
    expect(isCardProviderEnabled("")).toBe(true);
    expect(isCardProviderEnabled("true")).toBe(true);
    expect(isCardProviderEnabled("false")).toBe(false);
    expect(isCardProviderEnabled("typo")).toBe(false);
    expect(
      onlineArtworkFallback("https://images.example/card.webp", true),
    ).toMatchObject({ source: "https://images.example/card.webp" });
    expect(
      onlineArtworkFallback("https://images.example/card.webp", false),
    ).toEqual({
      source: "",
      status: "Proveedor de imágenes desactivado · solo caché local",
    });
  });

  it("rechaza catálogo y detalle sin contactar con el proveedor", async () => {
    vi.stubEnv("NEXT_PUBLIC_CARD_PROVIDER_ENABLED", "false");
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const [
      { GET: getCatalog },
      { GET: getCard },
      { refreshCatalog },
      { loadCardImage },
      { db },
    ] = await Promise.all([
      import("../src/app/api/catalog/route"),
      import("../src/app/api/catalog/cards/[printingId]/route"),
      import("../src/services/catalog"),
      import("../src/services/images"),
      import("../src/services/database"),
    ]);

    const catalogResponse = await getCatalog(
      new Request("http://localhost/api/catalog"),
    );
    const cardResponse = await getCard(
      new Request("http://localhost/api/catalog/cards/example"),
      { params: Promise.resolve({ printingId: "example" }) },
    );

    for (const response of [catalogResponse, cardResponse]) {
      expect(response.status).toBe(503);
      expect(response.headers.get("cache-control")).toBe("no-store");
      await expect(response.json()).resolves.toEqual({
        error: "El proveedor de cartas está desactivado.",
      });
    }
    await expect(refreshCatalog()).rejects.toThrow(
      "proveedor de cartas está desactivado",
    );
    await expect(
      loadCardImage("https://images.example/card.webp"),
    ).rejects.toThrow("no se descargarán imágenes nuevas");
    await db.images.put({
      url: "https://images.example/cached.webp",
      blob: new Blob(["cached"], { type: "image/webp" }),
    });
    await expect(
      loadCardImage("https://images.example/cached.webp"),
    ).resolves.toMatchObject({ cached: true });
    expect(fetcher).not.toHaveBeenCalled();
    await Promise.all([db.images.clear(), db.cards.clear(), db.meta.clear()]);
  });
});
