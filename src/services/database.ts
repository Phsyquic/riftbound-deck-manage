import Dexie, { type Table } from "dexie";
import type { Card, CatalogMeta, Deck, CachedImage } from "../models/types";
export class DeckDatabase extends Dexie {
  decks!: Table<Deck, string>;
  cards!: Table<Card, string>;
  meta!: Table<CatalogMeta, string>;
  images!: Table<CachedImage, string>;
  constructor(name = "riftbound-deck-manager") {
    super(name);
    this.version(1).stores({
      decks: "id, name, legend, updatedAt",
      cards: "id, name",
      meta: "key",
    });
    this.version(2).stores({ images: "url" });
  }
}
export const db = new DeckDatabase();
