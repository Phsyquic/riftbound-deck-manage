export const DECK_LIMITS = {
  requestBodyBytes: 25 * 1024 * 1024,
  backupBytes: 25 * 1024 * 1024,
  importDecks: 1_000,
  entriesPerDeck: 500,
  idBytes: 200,
  nameBytes: 500,
  legendBytes: 500,
  notesBytes: 100 * 1024,
  sourceTextBytes: 1024 * 1024,
  cardIdBytes: 200,
  entryOriginalBytes: 100 * 1024,
} as const;

const encoder = new TextEncoder();

export function isUtf8Within(value: string, maximumBytes: number) {
  return encoder.encode(value).byteLength <= maximumBytes;
}
