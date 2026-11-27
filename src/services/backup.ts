import {
  SECTIONS,
  SECTION_LABELS,
  type Backup,
  type Deck,
} from "../models/types";
import type { DeckRepository } from "./deck-repository";
import { normalizedDate, parseDeck } from "./deck-validation";
import { localDeckRepository } from "./decks";
import { DECK_LIMITS, isUtf8Within } from "./deck-limits";
function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
export function parseBackup(text: string): Backup {
  if (!isUtf8Within(text, DECK_LIMITS.backupBytes))
    throw new Error("La copia supera el tamaÃ±o mÃ¡ximo permitido.");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("El archivo no contiene JSON válido.");
  }
  if (
    !isRecord(data) ||
    data.format !== "riftbound-deck-manager" ||
    data.version !== 1 ||
    !normalizedDate(data.exportedAt) ||
    !Array.isArray(data.decks) ||
    data.decks.length > DECK_LIMITS.importDecks
  )
    throw new Error(
      "Copia incompatible: se requiere el formato Riftbound Deck Manager, versión 1.",
    );
  const ids = new Set<string>();
  const decks = data.decks.map((candidate) => {
    const deck = parseDeck(candidate);
    if (ids.has(deck.id))
      throw new Error(
        "La copia contiene un mazo inválido o identificadores duplicados. No se ha importado nada.",
      );
    ids.add(deck.id);
    return deck;
  });
  return {
    format: "riftbound-deck-manager",
    version: 1,
    exportedAt: normalizedDate(data.exportedAt)!,
    decks,
  };
}
export async function importBackup(
  backup: Backup,
  repository: DeckRepository = localDeckRepository,
): Promise<number> {
  // Revalidate at the storage boundary; never overwrite existing decks.
  const validated = parseBackup(JSON.stringify(backup));
  return repository.importDecks(validated.decks);
}
export async function exportBackup(
  repository: DeckRepository = localDeckRepository,
): Promise<void> {
  const backup = parseBackup(JSON.stringify({
    format: "riftbound-deck-manager",
    version: 1,
    exportedAt: new Date().toISOString(),
    decks: await repository.exportDecks(),
  }));
  download(
    JSON.stringify(backup, null, 2),
    `riftbound-backup-${new Date().toISOString().slice(0, 10)}.json`,
    "application/json",
  );
}
export function deckToText(deck: Deck): string {
  return SECTIONS.map(
    (section) =>
      `${SECTION_LABELS[section]}\n${deck.entries
        .filter((e) => e.section === section)
        .map((e) => `${e.quantity} ${e.name}`)
        .join("\n")}`,
  ).join("\n\n");
}
export function download(text: string, filename: string, type = "text/plain") {
  const url = URL.createObjectURL(
    new Blob([text], { type: `${type};charset=utf-8` }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.replace(/[<>:"/\\|?*]/g, "-");
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
