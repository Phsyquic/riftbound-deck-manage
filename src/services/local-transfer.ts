import type { Deck } from "../models/types";
import { parseDeck } from "./deck-validation";

export type LocalTransferStatus = "ready" | "duplicate" | "collision";

export interface LocalTransferItem {
  deck: Deck;
  status: LocalTransferStatus;
  reason: string;
}

function exactSignature(deck: Deck): string {
  const validated = parseDeck(deck);
  return JSON.stringify({
    ...validated,
    createdAt: new Date(validated.createdAt).toISOString(),
    updatedAt: new Date(validated.updatedAt).toISOString(),
  });
}

function contentSignature(deck: Deck): string {
  const validated = parseDeck(deck);
  return JSON.stringify({
    name: validated.name,
    legend: validated.legend,
    notes: validated.notes,
    sourceText: validated.sourceText,
    entries: validated.entries.map((entry) => ({
      section: entry.section,
      quantity: entry.quantity,
      name: entry.name,
      ...(entry.cardId === undefined ? {} : { cardId: entry.cardId }),
      original: entry.original,
    })),
  });
}

export function previewLocalTransfer(
  localDecks: readonly Deck[],
  remoteDecks: readonly Deck[],
): LocalTransferItem[] {
  const remoteById = new Map(remoteDecks.map((deck) => [deck.id, deck]));
  const remoteContent = new Set(remoteDecks.map(contentSignature));

  return localDecks.map((localDeck) => {
    const deck = parseDeck(localDeck);
    const sameId = remoteById.get(deck.id);
    if (sameId) {
      return exactSignature(sameId) === exactSignature(deck)
        ? {
            deck,
            status: "duplicate",
            reason: "Ya existe en la cuenta con el mismo identificador y contenido.",
          }
        : {
            deck,
            status: "collision",
            reason: "El identificador ya pertenece a otro mazo remoto.",
          };
    }
    if (remoteContent.has(contentSignature(deck))) {
      return {
        deck,
        status: "duplicate",
        reason: "Hay un mazo remoto con el mismo contenido.",
      };
    }
    return {
      deck,
      status: "ready",
      reason: "Listo para importar sin sobrescribir datos remotos.",
    };
  });
}
