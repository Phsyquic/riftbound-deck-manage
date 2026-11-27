import { afterEach, describe, expect, it, vi } from "vitest";
import {
  decodeCatalog,
  exactCard,
  refreshCatalog,
  suggestCards,
} from "../src/services/catalog";
import { parseDecklist, sectionHeader } from "../src/services/parser";
import { deckToText, importBackup, parseBackup } from "../src/services/backup";
import { db } from "../src/services/database";
import { deckRepository, emptyDeck } from "../src/services/decks";
import { parseDeck } from "../src/services/deck-validation";
import { SECTIONS, type Backup, type Card } from "../src/models/types";
const cards: Card[] = [
  {
    id: "legend",
    name: "Jinx, Loose Cannon",
    aliases: ["Jinx, Loose Cannon"],
    type: "Legend",
    supertype: "",
    domains: ["Fury", "Chaos"],
    text: "",
  },
  {
    id: "champion",
    name: "Jinx, Demolitionist",
    aliases: ["Jinx, Demolitionist"],
    type: "Unit",
    supertype: "Champion",
    domains: ["Fury"],
    text: "",
  },
  {
    id: "spell",
    name: "Get Excited!",
    aliases: ["Get Excited!"],
    type: "Spell",
    supertype: "",
    domains: ["Fury"],
    text: "",
  },
  {
    id: "field",
    name: "Zaun",
    aliases: ["Zaun"],
    type: "Battlefield",
    supertype: "",
    domains: [],
    text: "",
  },
  {
    id: "rune",
    name: "Fury Rune",
    aliases: ["Fury Rune"],
    type: "Rune",
    supertype: "Basic",
    domains: ["Fury"],
    text: "",
  },
];
const text =
  "Legend\n1 Jinx, Loose Cannon\n\nChampion\n1x Jinx, Demolitionist\nMain Deck (40)\n3xGet Excited!\nBattlefields:\nZaun x1\nRune Pool\n12 Fury Rune\nSideboard\n2 Get Excited!";
const makeDeck = () => ({
  ...emptyDeck(),
  name: "Test Jinx",
  entries: parseDecklist(text, cards),
  sourceText: text,
});
const makeBackup = (): Backup => ({
  format: "riftbound-deck-manager",
  version: 1,
  exportedAt: new Date().toISOString(),
  decks: [makeDeck()],
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all([db.decks.clear(), db.cards.clear(), db.meta.clear()]);
});
describe("importación y revisión", () => {
  it("interpreta las seis secciones y formatos de cantidades", () => {
    const entries = parseDecklist(text, cards);
    expect(entries.map((e) => e.section)).toEqual(SECTIONS);
    expect(entries.map((e) => e.quantity)).toEqual([1, 1, 3, 1, 12, 2]);
    expect(entries.every((e) => e.cardId)).toBe(true);
  });
  it.each(["Main Deck (40)", "[Main Deck]", "## Main Deck:", "Main Deck: 40"])(
    "reconoce encabezado %s",
    (header) => expect(sectionHeader(header)).toBe("main"),
  );
  it("conserva cartas OCR dudosas y solo sugiere correcciones", () => {
    const entry = parseDecklist("Main Deck\n3 Get Exc1ted!", cards)[0];
    expect(entry.name).toBe("Get Exc1ted!");
    expect(entry.cardId).toBeUndefined();
    expect(entry.original).toBe("3 Get Exc1ted!");
    expect(suggestCards(entry.name, cards)[0].name).toBe("Get Excited!");
  });
  it("no elige automáticamente nombres ambiguos", () => {
    expect(
      exactCard("Get Excited!", [...cards, { ...cards[2], id: "other" }]),
    ).toBeUndefined();
  });
  it("mantiene líneas desconocidas y cantidades inválidas para revisión", () => {
    const entries = parseDecklist(
      "Main Deck\n0 Get Excited!\n???\n-1 Get Excited!",
      cards,
    );
    expect(entries).toHaveLength(3);
    expect(entries[0]).toMatchObject({ name: "0 Get Excited!", quantity: 1 });
    expect(entries[2].cardId).toBeUndefined();
  });
  it("infiere tipos sin encabezado y respeta sideboard explícito", () => {
    expect(parseDecklist("1 Fury Rune", cards)[0].section).toBe("runes");
    expect(parseDecklist("Sideboard\n1 Fury Rune", cards)[0].section).toBe(
      "sideboard",
    );
  });
  it("exportación de texto conserva secciones, nombres y cantidades", () => {
    const deck = makeDeck();
    const result = parseDecklist(deckToText(deck), cards);
    expect(
      result.map(({ name, quantity, section }) => ({
        name,
        quantity,
        section,
      })),
    ).toEqual(
      deck.entries.map(({ name, quantity, section }) => ({
        name,
        quantity,
        section,
      })),
    );
  });
});
describe("catálogo local", () => {
  it("agrupa variantes por oracle_id y mantiene los alias", () => {
    const raw = {
      oracle_id: "a",
      name: "A",
      cleanName: "A",
      type: "Unit",
      domains: [],
    };
    expect(
      decodeCatalog({ cards: [raw, { ...raw, name: "A (Alternate)" }] }),
    ).toMatchObject([{ id: "a", aliases: ["A", "A (Alternate)"] }]);
  });
  it("rechaza respuestas vacías o corruptas", () => {
    expect(() => decodeCatalog({ cards: [] })).toThrow();
    expect(() => decodeCatalog({ cards: [{ name: "A" }] })).toThrow();
  });
  it("no destruye el catálogo anterior ante fallo de red o esquema", async () => {
    await db.cards.bulkPut(cards);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response('{"cards":[]}', { status: 200 })),
    );
    await expect(refreshCatalog()).rejects.toThrow();
    expect(await db.cards.count()).toBe(cards.length);
  });
  it("gestiona HTTP 503 y respeta la frecuencia diaria", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 503 })),
    );
    await expect(refreshCatalog()).rejects.toThrow("503");
    await db.meta.put({
      key: "catalog",
      count: 5,
      updatedAt: new Date().toISOString(),
    });
    await expect(refreshCatalog()).rejects.toThrow("24 horas");
  });
});
describe("persistencia y copias JSON", () => {
  it("guarda metadatos y duplica con identificadores independientes", async () => {
    const deck = makeDeck();
    await deckRepository.save(deck);
    await deckRepository.duplicate(deck);
    const saved = await db.decks.toArray();
    expect(saved).toHaveLength(2);
    expect(new Set(saved.map((d) => d.id)).size).toBe(2);
    expect((await db.decks.get(deck.id))?.legend).toBe("Jinx, Loose Cannon");
    await deckRepository.remove(deck.id);
    expect(await db.decks.count()).toBe(1);
  });
  it("valida todos los mazos antes de importar y no sobrescribe colisiones", async () => {
    const backup = makeBackup();
    await importBackup(backup);
    await importBackup(backup);
    const saved = await db.decks.toArray();
    expect(saved).toHaveLength(2);
    expect(saved.find((d) => d.id === backup.decks[0].id)?.name).toBe(
      "Test Jinx",
    );
    expect(saved.some((d) => d.name.endsWith("(importado)"))).toBe(true);
    expect(saved[0].createdAt).toBe(backup.decks[0].createdAt);
  });
  it("rechaza datos incompletos, cantidades negativas y versiones desconocidas", async () => {
    const backup = makeBackup();
    backup.decks.push({ ...makeDeck(), name: "" });
    await expect(importBackup(backup)).rejects.toThrow();
    expect(await db.decks.count()).toBe(0);
    const negative = makeBackup();
    negative.decks[0].entries[0].quantity = -1;
    expect(() => parseBackup(JSON.stringify(negative))).toThrow();
    expect(() => parseBackup('{"version":999}')).toThrow();
    expect(() => parseBackup("bad json")).toThrow();
  });
  it("rechaza ids duplicados en una copia", () => {
    const backup = makeBackup();
    backup.decks.push(backup.decks[0]);
    expect(() => parseBackup(JSON.stringify(backup))).toThrow();
  });
  it("normaliza fechas de backups y mazos para ordenación cronológica", () => {
    const backup = makeBackup();
    backup.exportedAt = "2026-01-01T01:00:00+01:00";
    backup.decks[0].createdAt = "2026-01-01T01:00:00+01:00";
    backup.decks[0].updatedAt = "2025-12-31T19:00:00-05:00";
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.exportedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(parsed.decks[0].createdAt).toBe("2026-01-01T00:00:00.000Z");
    expect(parsed.decks[0].updatedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(parseDeck(parsed.decks[0])).toEqual(parsed.decks[0]);
  });
  it("rechaza copias que exceden el límite explícito antes de importarlas", () => {
    const backup = makeBackup();
    backup.decks = Array.from({ length: 1_001 }, (_, index) => ({
      ...makeDeck(),
      id: `deck-${index}`,
    }));
    expect(() => parseBackup(JSON.stringify(backup))).toThrow();
  });
  it("rechaza fechas ISO con días inexistentes en mazos y backups", () => {
    const deck = makeDeck();
    deck.createdAt = "2026-02-30T10:00:00.000Z";
    expect(() => parseDeck(deck)).toThrow();
    const backup = makeBackup();
    backup.exportedAt = "2026-02-30T10:00:00.000Z";
    expect(() => parseBackup(JSON.stringify(backup))).toThrow();
  });
});
