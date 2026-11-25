import {
  SECTIONS,
  type Deck,
  type DeckEntry,
  type Section,
} from "../models/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function parseEntry(value: unknown, ids: Set<string>): DeckEntry {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    value.id.length === 0 ||
    ids.has(value.id) ||
    !SECTIONS.includes(value.section as Section) ||
    !Number.isInteger(value.quantity) ||
    Number(value.quantity) < 1 ||
    Number(value.quantity) > 999 ||
    typeof value.name !== "string" ||
    value.name.trim().length === 0 ||
    typeof value.original !== "string" ||
    (value.cardId !== undefined && typeof value.cardId !== "string")
  ) {
    throw new Error("El mazo contiene una entrada de carta inválida.");
  }

  ids.add(value.id);
  return {
    id: value.id,
    section: value.section as Section,
    quantity: value.quantity as number,
    name: value.name,
    ...(value.cardId === undefined ? {} : { cardId: value.cardId }),
    original: value.original,
  };
}

export function parseDeck(value: unknown): Deck {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    value.id.length === 0 ||
    typeof value.name !== "string" ||
    value.name.trim().length === 0 ||
    typeof value.legend !== "string" ||
    typeof value.notes !== "string" ||
    typeof value.sourceText !== "string" ||
    !isDate(value.createdAt) ||
    !isDate(value.updatedAt) ||
    !Array.isArray(value.entries) ||
    value.entries.length > 5_000
  ) {
    throw new Error("El mazo no tiene una estructura válida.");
  }

  const entryIds = new Set<string>();
  return {
    id: value.id,
    name: value.name,
    legend: value.legend,
    notes: value.notes,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    entries: value.entries.map((entry) => parseEntry(entry, entryIds)),
    sourceText: value.sourceText,
  };
}

export function prepareDeckForSave(deck: Deck, now = new Date()): Deck {
  const validated = parseDeck(deck);
  return {
    ...validated,
    name: validated.name.trim(),
    legend:
      validated.entries.find((entry) => entry.section === "legend")?.name ??
      "",
    updatedAt: now.toISOString(),
  };
}
