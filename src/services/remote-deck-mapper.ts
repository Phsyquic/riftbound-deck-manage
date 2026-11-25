import { parseDeck } from "./deck-validation";
import type { Deck } from "../models/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function deckFromRemoteRow(value: unknown): Deck {
  if (!isRecord(value) || !Array.isArray(value.deck_entries)) {
    throw new Error("La respuesta remota contiene un mazo inválido.");
  }

  const entries = [...value.deck_entries]
    .sort((left, right) => {
      const leftPosition = isRecord(left) ? Number(left.position) : -1;
      const rightPosition = isRecord(right) ? Number(right.position) : -1;
      return leftPosition - rightPosition;
    })
    .map((entry) => {
      if (!isRecord(entry)) return entry;
      return {
        id: entry.id,
        section: entry.section,
        quantity: entry.quantity,
        name: entry.name,
        ...(entry.card_id === null || entry.card_id === undefined
          ? {}
          : { cardId: entry.card_id }),
        original: entry.original,
      };
    });

  return parseDeck({
    id: value.id,
    name: value.name,
    legend: value.legend,
    notes: value.notes,
    sourceText: value.source_text,
    createdAt: value.created_at,
    updatedAt: value.updated_at,
    entries,
  });
}

export function deckToRemoteRpc(deck: Deck) {
  const validated = parseDeck(deck);
  return {
    p_id: validated.id,
    p_name: validated.name,
    p_legend: validated.legend,
    p_notes: validated.notes,
    p_source_text: validated.sourceText,
    p_created_at: validated.createdAt,
    p_updated_at: validated.updatedAt,
    p_entries: validated.entries,
  };
}
