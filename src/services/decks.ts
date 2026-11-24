import type { Deck } from "../models/types";
import { db } from "./database";
export const deckRepository = {
  async save(deck: Deck) {
    await db.decks.put({
      ...deck,
      name: deck.name.trim(),
      legend: deck.entries.find((e) => e.section === "legend")?.name ?? "",
      updatedAt: new Date().toISOString(),
    });
  },
  async remove(id: string) {
    await db.decks.delete(id);
  },
  async duplicate(deck: Deck) {
    const now = new Date().toISOString();
    await db.decks.add({
      ...deck,
      id: crypto.randomUUID(),
      name: `${deck.name} (copia)`,
      createdAt: now,
      updatedAt: now,
      entries: deck.entries.map((e) => ({ ...e, id: crypto.randomUUID() })),
    });
  },
};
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
