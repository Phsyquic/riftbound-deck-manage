import { afterEach, describe, expect, it, vi } from "vitest";
import {
  allowCatalogRequest,
  fetchCardDetail,
  fetchCatalog,
  requestClient,
  validPrintingId,
} from "../src/server/rifthunt";

afterEach(() => vi.unstubAllGlobals());

describe("pasarela acotada de RiftHunt", () => {
  it("usa endpoints fijos, User-Agent, caché diaria y timeout", async () => {
    const fetcher = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response('{"cards":[{"name":"Synthetic"}]}', {
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    vi.stubGlobal("fetch", fetcher);
    await expect(fetchCatalog()).resolves.toMatchObject({ cards: [{}] });
    await expect(fetchCardDetail("printing_1-A")).resolves.toMatchObject({
      cards: [{}],
    });
    expect(fetcher.mock.calls[0][0]).toBe(
      "https://api.rifthunt.com/bulk/cards",
    );
    expect(fetcher.mock.calls[1][0]).toBe(
      "https://api.rifthunt.com/cards/printing_1-A",
    );
    for (const [, options] of fetcher.mock.calls) {
      expect(options.headers["User-Agent"]).toContain("RiftboundDeckManager");
      expect(options.next).toEqual({ revalidate: 86_400 });
      expect(options.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it("rechaza ids, contenido y tamaños no admitidos", async () => {
    expect(validPrintingId("../cards?all=true")).toBe(false);
    await expect(fetchCardDetail("../cards?all=true")).rejects.toThrow(
      "no válido",
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("<html></html>", {
          headers: { "Content-Type": "text/html" },
        }),
      ),
    );
    await expect(fetchCatalog()).rejects.toThrow("tipo de contenido");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("{}", {
          headers: {
            "Content-Type": "application/json",
            "Content-Length": String(9 * 1024 * 1024),
          },
        }),
      ),
    );
    await expect(fetchCatalog()).rejects.toThrow("límite");
  });

  it("limita abusos por cliente y prefiere la cabecera de plataforma", () => {
    const request = new Request("http://localhost/api/catalog", {
      headers: {
        "x-vercel-forwarded-for": "trusted-client",
        "x-forwarded-for": "spoofed-client, proxy",
      },
    });
    expect(requestClient(request)).toBe("trusted-client");
    const client = crypto.randomUUID();
    for (let count = 0; count < 8; count++)
      expect(allowCatalogRequest(client, 10_000)).toBe(true);
    expect(allowCatalogRequest(client, 10_000)).toBe(false);
    for (let count = 1; count < 8; count++)
      expect(allowCatalogRequest(client, 10_000 + count * 1_000)).toBe(true);
    expect(allowCatalogRequest(client, 70_000)).toBe(true);
  });

  it("no carga la cuota global con rechazos de un atacante", () => {
    const start = 1_000_000;
    const attacker = crypto.randomUUID();
    const accepted = Array.from({ length: 120 }, () =>
      allowCatalogRequest(attacker, start),
    ).filter(Boolean);
    expect(accepted).toHaveLength(8);

    // The next second has global capacity: 112 client-denied attempts did not
    // consume it, so an unrelated client is admitted.
    expect(allowCatalogRequest(crypto.randomUUID(), start + 1_000)).toBe(true);
  });

  it("mantiene los límites globales reales", () => {
    const start = 2_000_000;
    for (let second = 0; second < 15; second++) {
      for (let request = 0; request < 8; request++) {
        expect(
          allowCatalogRequest(
            `global-${second}-${request}`,
            start + second * 1_000,
          ),
        ).toBe(true);
      }
    }
    expect(allowCatalogRequest("global-overflow", start + 15_000)).toBe(false);
    expect(allowCatalogRequest("global-reset", start + 60_000)).toBe(true);
  });
});
