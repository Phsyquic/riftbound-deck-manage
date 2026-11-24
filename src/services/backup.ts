import {
  SECTIONS,
  SECTION_LABELS,
  type Backup,
  type Deck,
} from "../models/types";
import { db } from "./database";
function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function validDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}
export function parseBackup(text: string): Backup {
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
    !validDate(data.exportedAt) ||
    !Array.isArray(data.decks) ||
    data.decks.length > 10_000
  )
    throw new Error(
      "Copia incompatible: se requiere el formato Riftbound Deck Manager, versión 1.",
    );
  const ids = new Set<string>();
  for (const deck of data.decks) {
    if (
      !isRecord(deck) ||
      typeof deck.id !== "string" ||
      !deck.id ||
      ids.has(deck.id) ||
      typeof deck.name !== "string" ||
      !deck.name.trim() ||
      typeof deck.notes !== "string" ||
      typeof deck.legend !== "string" ||
      typeof deck.sourceText !== "string" ||
      !validDate(deck.createdAt) ||
      !validDate(deck.updatedAt) ||
      !Array.isArray(deck.entries) ||
      deck.entries.length > 5000
    )
      throw new Error(
        "La copia contiene un mazo inválido o identificadores duplicados. No se ha importado nada.",
      );
    ids.add(deck.id);
    const entryIds = new Set<string>();
    for (const entry of deck.entries) {
      if (
        !isRecord(entry) ||
        typeof entry.id !== "string" ||
        !entry.id ||
        entryIds.has(entry.id) ||
        !SECTIONS.includes(entry.section as (typeof SECTIONS)[number]) ||
        !Number.isInteger(entry.quantity) ||
        Number(entry.quantity) < 1 ||
        Number(entry.quantity) > 999 ||
        typeof entry.name !== "string" ||
        !entry.name.trim() ||
        typeof entry.original !== "string" ||
        (entry.cardId !== undefined && typeof entry.cardId !== "string")
      )
        throw new Error(
          "La copia contiene cartas inválidas. No se ha importado nada.",
        );
      entryIds.add(entry.id);
    }
  }
  return data as unknown as Backup;
}
export async function importBackup(backup: Backup): Promise<number> {
  // Revalidate at the storage boundary; never overwrite existing decks.
  const validated = parseBackup(JSON.stringify(backup));
  await db.transaction("rw", db.decks, async () => {
    for (const deck of validated.decks) {
      const exists = await db.decks.get(deck.id);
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
  return validated.decks.length;
}
export async function exportBackup(): Promise<void> {
  const backup: Backup = {
    format: "riftbound-deck-manager",
    version: 1,
    exportedAt: new Date().toISOString(),
    decks: await db.decks.toArray(),
  };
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
