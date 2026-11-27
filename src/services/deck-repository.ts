import type { Deck } from "../models/types";

export type DeckSort = "recent" | "name";
export type DeckQuery = { query?: string; sort?: DeckSort };
export type DeckRepositoryMode = "local" | "remote";
export type DeckImportOptions = { collision?: "copy" | "reject" };

export interface DeckRepository {
  readonly mode: DeckRepositoryMode;
  list(options?: DeckQuery): Promise<Deck[]>;
  get(id: string): Promise<Deck | undefined>;
  save(deck: Deck): Promise<Deck>;
  remove(id: string): Promise<void>;
  duplicate(deck: Deck): Promise<Deck>;
  importDecks(decks: Deck[], options?: DeckImportOptions): Promise<number>;
  exportDecks(): Promise<Deck[]>;
}

export function filterAndSortDecks(
  decks: readonly Deck[],
  { query = "", sort = "recent" }: DeckQuery = {},
): Deck[] {
  const normalizedQuery = query.trim().toLocaleLowerCase("es");
  return decks
    .filter((deck) =>
      `${deck.name} ${deck.legend} ${deck.notes}`
        .toLocaleLowerCase("es")
        .includes(normalizedQuery),
    )
    .sort((left, right) =>
      sort === "name"
        ? left.name.localeCompare(right.name, "es")
        : Date.parse(right.updatedAt) - Date.parse(left.updatedAt) ||
          right.id.localeCompare(left.id),
    );
}

export function duplicateDeck(deck: Deck, now = new Date()): Deck {
  const timestamp = now.toISOString();
  return {
    ...deck,
    id: crypto.randomUUID(),
    name: `${deck.name} (copia)`,
    createdAt: timestamp,
    updatedAt: timestamp,
    entries: deck.entries.map((entry) => ({
      ...entry,
      id: crypto.randomUUID(),
    })),
  };
}
