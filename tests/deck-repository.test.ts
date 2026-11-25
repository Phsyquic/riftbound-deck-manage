import { afterEach, describe, expect, it, vi } from "vitest";
import type { Deck } from "../src/models/types";
import type { DeckRepository } from "../src/services/deck-repository";
import { filterAndSortDecks } from "../src/services/deck-repository";
import { parseDeck } from "../src/services/deck-validation";
import { db } from "../src/services/database";
import { localDeckRepository } from "../src/services/decks";
import { deckFromRemoteRow } from "../src/services/remote-deck-mapper";
import { createRemoteDeckRepository } from "../src/services/remote-decks";

function makeDeck(id: string, name = `Mazo ${id}`): Deck {
  return {
    id,
    name,
    legend: "Leyenda conservada",
    notes: "línea uno\nlínea dos",
    createdAt: "2026-11-20T10:00:00.000Z",
    updatedAt: "2026-11-21T10:00:00.000Z",
    sourceText: "Legend\n1 Ahri\n\nMain Deck\n3 Charm",
    entries: [
      {
        id: `${id}-main`,
        section: "main",
        quantity: 3,
        name: "Charm",
        cardId: "card-charm",
        original: "3 Charm\ncontinuación OCR",
      },
      {
        id: `${id}-legend`,
        section: "legend",
        quantity: 1,
        name: "Ahri",
        original: "1 Ahri",
      },
    ],
  };
}

function installRemoteApi() {
  const decks = new Map<string, Deck>();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(
        typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
        "http://localhost",
      );
      if (url.pathname === "/api/decks" && (!init?.method || init.method === "GET")) {
        return Response.json({
          decks: filterAndSortDecks([...decks.values()], {
            query: url.searchParams.get("query") ?? "",
            sort: url.searchParams.get("sort") === "name" ? "name" : "recent",
          }),
        });
      }
      if (url.pathname === "/api/decks/import" && init?.method === "POST") {
        const payload = JSON.parse(String(init.body)) as { decks: Deck[] };
        const imported = payload.decks.map(parseDeck);
        imported.forEach((deck) => decks.set(deck.id, deck));
        return Response.json({ count: imported.length });
      }
      if (url.pathname === "/api/decks" && init?.method === "POST") {
        const payload = JSON.parse(String(init.body)) as { deck: Deck };
        const deck = parseDeck(payload.deck);
        decks.set(deck.id, deck);
        return Response.json({ deck });
      }
      const id = decodeURIComponent(url.pathname.slice("/api/decks/".length));
      if (init?.method === "DELETE") {
        decks.delete(id);
        return Response.json({ ok: true });
      }
      const deck = decks.get(id);
      return deck
        ? Response.json({ deck })
        : Response.json({ message: "Mazo no encontrado." }, { status: 404 });
    }),
  );
  return decks;
}

async function verifyContract(repository: DeckRepository) {
  const first = makeDeck("first", "Zeta");
  const second = {
    ...makeDeck("second", "Alfa"),
    updatedAt: "2026-11-22T10:00:00.000Z",
  };
  const savedFirst = await repository.save(first);
  await repository.save(second);

  expect(savedFirst.legend).toBe("Ahri");
  expect((await repository.get("first"))?.sourceText).toBe(first.sourceText);
  expect((await repository.get("first"))?.entries).toEqual(first.entries);
  expect((await repository.list({ sort: "name" })).map((deck) => deck.name)).toEqual([
    "Alfa",
    "Zeta",
  ]);
  expect(await repository.list({ query: "línea dos" })).toHaveLength(2);

  const copy = await repository.duplicate(first);
  expect(copy.id).not.toBe(first.id);
  expect(copy.entries.map((entry) => entry.id)).not.toEqual(
    first.entries.map((entry) => entry.id),
  );
  expect(await repository.exportDecks()).toHaveLength(3);

  await repository.importDecks([first]);
  const imported = await repository.list({ query: "importado" });
  expect(imported).toHaveLength(1);
  expect(imported[0]).toMatchObject({
    sourceText: first.sourceText,
    notes: first.notes,
    createdAt: first.createdAt,
  });
  expect(imported[0].entries).toEqual(first.entries);

  await repository.remove("first");
  expect(await repository.get("first")).toBeUndefined();
}

afterEach(async () => {
  vi.unstubAllGlobals();
  await db.decks.clear();
});

describe("contrato común de repositorio de mazos", () => {
  it("cumple CRUD, consulta, duplicación, importación y exportación en Dexie", async () => {
    await verifyContract(localDeckRepository);
  });

  it("cumple el mismo contrato mediante la API remota", async () => {
    installRemoteApi();
    await verifyContract(createRemoteDeckRepository("user-a"));
  });

  it("comparte búsqueda y orden sin mezclar reglas de persistencia", () => {
    const first = makeDeck("1", "Beta");
    const second = { ...makeDeck("2", "Águila"), notes: "objetivo único" };
    expect(filterAndSortDecks([first, second], { query: "ÚNICO" })).toEqual([second]);
    expect(filterAndSortDecks([first, second], { sort: "name" })).toEqual([
      second,
      first,
    ]);
  });
});

describe("límites remoto y estructural", () => {
  it("reconstruye orden, campos opcionales y texto multilínea de Supabase", () => {
    expect(
      deckFromRemoteRow({
        id: "remote",
        name: "Remoto",
        legend: "Ahri",
        notes: "uno\ndos",
        source_text: "Main Deck\n3 Charm",
        created_at: "2026-11-20T10:00:00.000Z",
        updated_at: "2026-11-21T10:00:00.000Z",
        deck_entries: [
          {
            id: "second",
            position: 1,
            section: "main",
            quantity: 3,
            name: "Charm",
            card_id: null,
            original: "3 Charm\nsegunda línea",
          },
          {
            id: "first",
            position: 0,
            section: "legend",
            quantity: 1,
            name: "Ahri",
            card_id: "ahri-card",
            original: "1 Ahri",
          },
        ],
      }).entries,
    ).toEqual([
      expect.objectContaining({ id: "first", cardId: "ahri-card" }),
      expect.not.objectContaining({ cardId: expect.anything() }),
    ]);
  });

  it("rechaza el mazo inválido antes de iniciar una escritura remota", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const invalid = makeDeck("invalid");
    invalid.entries[1].id = invalid.entries[0].id;
    await expect(createRemoteDeckRepository("user-a").save(invalid)).rejects.toThrow(
      "entrada de carta inválida",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("traduce fallos de red y autorización sin presentar éxito", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await expect(createRemoteDeckRepository("user-a").list()).rejects.toMatchObject({
      code: "network",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { message: "La sesión ha caducado. Inicia sesión de nuevo." },
          { status: 401 },
        ),
      ),
    );
    await expect(createRemoteDeckRepository("user-a").list()).rejects.toMatchObject({
      code: "unauthorized",
    });
  });

  it("deduplica pulsaciones remotas concurrentes sobre la misma operación", async () => {
    const decks = installRemoteApi();
    const repository = createRemoteDeckRepository("user-a");
    const source = makeDeck("source");
    await repository.save(source);
    const [left, right] = await Promise.all([
      repository.duplicate(source),
      repository.duplicate(source),
    ]);
    expect(left.id).toBe(right.id);
    expect(decks.size).toBe(2);
  });

  it("envía una importación completa en una sola operación y propaga rollback", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ decks: [] }))
      .mockResolvedValueOnce(
        Response.json(
          { message: "La colección fue rechazada y no se guardó ningún mazo." },
          { status: 422 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);
    const repository = createRemoteDeckRepository("user-a");
    await expect(
      repository.importDecks([makeDeck("batch-one"), makeDeck("batch-two")]),
    ).rejects.toMatchObject({ code: "invalid" });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/decks/import");
    const request = fetchMock.mock.calls[1]?.[1] as RequestInit;
    expect(JSON.parse(String(request.body))).toMatchObject({
      decks: [{ id: "batch-one" }, { id: "batch-two" }],
    });
    expect(fetchMock.mock.calls.some(([path]) => path === "/api/decks")).toBe(
      true,
    );
  });

  it("transfiere identificadores exactos sin renombrar colisiones silenciosamente", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ count: 1 }));
    vi.stubGlobal("fetch", fetchMock);
    const source = makeDeck("local-id");
    await expect(
      createRemoteDeckRepository("user-a").importDecks([source], {
        collision: "reject",
      }),
    ).resolves.toBe(1);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/decks/import");
    expect(JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body))).toEqual({
      decks: [source],
    });
  });

  it("vincula cada request a la identidad esperada y permite abortar al cambiar de cuenta", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn(
      (_path: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const pending = createRemoteDeckRepository("account-a", controller.signal).list();
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).headers).toMatchObject({
      "X-Riftbound-User": "account-a",
    });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: "network" });
  });
});
