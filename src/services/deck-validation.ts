import {
  SECTIONS,
  type Deck,
  type DeckEntry,
  type Section,
} from "../models/types";
import { DECK_LIMITS, isUtf8Within } from "./deck-limits";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function normalizedDate(value: unknown): string | undefined {
  if (typeof value !== "string" || value.trim().length === 0) return;
  const calendar = /^(\d{4})-(\d{2})-(\d{2})(?:T|$)/.exec(value);
  if (!calendar) return;
  const year = Number(calendar[1]);
  const month = Number(calendar[2]);
  const day = Number(calendar[3]);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day
  )
    return;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : undefined;
}

function parseEntry(value: unknown, ids: Set<string>): DeckEntry {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    value.id.length === 0 ||
    !isUtf8Within(value.id, DECK_LIMITS.idBytes) ||
    ids.has(value.id) ||
    !SECTIONS.includes(value.section as Section) ||
    !Number.isInteger(value.quantity) ||
    Number(value.quantity) < 1 ||
    Number(value.quantity) > 999 ||
    typeof value.name !== "string" ||
    value.name.trim().length === 0 ||
    !isUtf8Within(value.name, DECK_LIMITS.nameBytes) ||
    typeof value.original !== "string" ||
    !isUtf8Within(value.original, DECK_LIMITS.entryOriginalBytes) ||
    (value.cardId !== undefined &&
      (typeof value.cardId !== "string" ||
        !isUtf8Within(value.cardId, DECK_LIMITS.cardIdBytes)))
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
  const createdAt = normalizedDate(isRecord(value) ? value.createdAt : undefined);
  const updatedAt = normalizedDate(isRecord(value) ? value.updatedAt : undefined);
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    value.id.length === 0 ||
    !isUtf8Within(value.id, DECK_LIMITS.idBytes) ||
    typeof value.name !== "string" ||
    value.name.trim().length === 0 ||
    !isUtf8Within(value.name, DECK_LIMITS.nameBytes) ||
    typeof value.legend !== "string" ||
    !isUtf8Within(value.legend, DECK_LIMITS.legendBytes) ||
    typeof value.notes !== "string" ||
    !isUtf8Within(value.notes, DECK_LIMITS.notesBytes) ||
    typeof value.sourceText !== "string" ||
    !isUtf8Within(value.sourceText, DECK_LIMITS.sourceTextBytes) ||
    !createdAt ||
    !updatedAt ||
    !Array.isArray(value.entries) ||
    value.entries.length > DECK_LIMITS.entriesPerDeck
  ) {
    throw new Error("El mazo no tiene una estructura válida.");
  }

  const entryIds = new Set<string>();
  return {
    id: value.id,
    name: value.name,
    legend: value.legend,
    notes: value.notes,
    createdAt,
    updatedAt,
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
