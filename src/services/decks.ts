import type { Deck } from "../models/types";
import { db } from "./database";
import {
  duplicateDeck,
  filterAndSortDecks,
  type DeckRepository,
} from "./deck-repository";
import { parseDeck, prepareDeckForSave } from "./deck-validation";

export const localDeckRepository: DeckRepository = {
  mode: "local",
  async list(options) {
    return filterAndSortDecks(await db.decks.toArray(), options);
  },
  async get(id) {
    const deck = await db.decks.get(id);
    return deck ? parseDeck(deck) : undefined;
  },
  async save(deck) {
    const saved = prepareDeckForSave(deck);
    await db.decks.put(saved);
    return saved;
  },
  async remove(id) {
    await db.decks.delete(id);
  },
  async duplicate(deck) {
    const copy = duplicateDeck(parseDeck(deck));
    await db.decks.add(copy);
    return copy;
  },
  async importDecks(decks, options) {
    const validated = decks.map(parseDeck);
    await db.transaction("rw", db.decks, async () => {
      for (const deck of validated) {
        const exists = await db.decks.get(deck.id);
        if (exists && options?.collision === "reject") {
          throw new Error("Ya existe un mazo local con ese identificador.");
        }
        await db.decks.add(
          exists
            ? {
                ...deck,
                id: crypto.randomUUID(),
                name: `${deck.name} (importado)`,
              }
            : deck,
        );
      }
    });
    return validated.length;
  },
  async exportDecks() {
    return (await db.decks.toArray()).map(parseDeck);
  },
};

// Kept as a compatibility alias for callers that explicitly need local mode.
export const deckRepository = localDeckRepository;
export function emptyDeck(): Deck {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name: "",
    legend: "",
    notes: "",
    createdAt: now,
    updatedAt: now,
    entries: [],
    sourceText: "",
  };
}
