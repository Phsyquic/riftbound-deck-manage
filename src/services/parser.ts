import type { Card, DeckEntry, Section } from "../models/types";
import { exactCard, normalizeName } from "./catalog";
const headers: Record<string, Section> = Object.assign(Object.create(null), {
  legend: "legend",
  legends: "legend",
  leyenda: "legend",
  champion: "champion",
  champions: "champion",
  campeon: "champion",
  campeón: "champion",
  "chosen champion": "champion",
  "main deck": "main",
  maindeck: "main",
  main: "main",
  deck: "main",
  "mazo principal": "main",
  battlefields: "battlefields",
  battlefield: "battlefields",
  "campos de batalla": "battlefields",
  "rune pool": "runes",
  "rune deck": "runes",
  runedeck: "runes",
  runepool: "runes",
  runes: "runes",
  runas: "runes",
  sideboard: "sideboard",
  side: "sideboard",
  banquillo: "sideboard",
});
// Remove presentation markup before interpreting headers or quantities, while
// retaining the untouched source line on each entry for the review screen.
function plainDecklistLine(line: string): string {
  let result = line.trim().replace(/^(?:>\s*)+/, "");
  result = result.replace(/^(?:[-+•]\s+|\*\s+)/, "");
  // Multiple passes also handle nested wrappers such as **`3x`**.
  for (let pass = 0; pass < 3; pass++) {
    result = result.replace(/(\*\*|__|`)(.+?)\1/g, "$2");
  }
  return result
    .replace(/^([*_])(.+)\1$/, "$2")
    .replace(/^([*_])(\d+\s*[x×]?)\1/i, "$2")
    .trim();
}

function displayName(value: string): string {
  return value.normalize("NFKC").replace(/\s+/g, " ").trim();
}
export function sectionHeader(line: string): Section | undefined {
  const key = normalizeName(plainDecklistLine(line))
    .replace(/^[#\s[-]+/, "")
    .replace(/\]/g, "")
    .replace(/\s*\(?\d+\)?\s*:?$/, "")
    .replace(/[:\s-]+$/, "");
  return Object.hasOwn(headers, key) ? headers[key] : undefined;
}
function cardLine(content: string) {
  const prefix =
    content.match(/^(\d+)\s*[x×]?\s+(.+)$/i) ??
    content.match(/^(\d+)[x×](.+)$/i);
  const suffix = !prefix ? content.match(/^(.+?)\s+[x×]\s*(\d+)$/i) : null;
  return {
    quantity: prefix ? Number(prefix[1]) : suffix ? Number(suffix[2]) : 1,
    name: (prefix ? prefix[2] : suffix ? suffix[1] : content).trim(),
    hasQuantity: Boolean(prefix || suffix),
  };
}
const standaloneQuantity = /^(\d+)\s*[x×]?$/i;
const MAX_ENTRY_QUANTITY = 999;

function validQuantity(quantity: number, name: string) {
  return Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= MAX_ENTRY_QUANTITY && name.length > 0;
}

export function parseDecklist(text: string, cards: Card[]): DeckEntry[] {
  let section: Section = "main";
  let explicit = false;
  const lines = text.split(/\r\n?|\n/);
  const entries: DeckEntry[] = [];
  for (let index = 0; index < lines.length; index++) {
    const raw = lines[index];
    const line = plainDecklistLine(raw);
    if (!line || line.startsWith("//")) continue;
    const header = sectionHeader(line);
    if (header) {
      section = header;
      explicit = true;
      continue;
    }
    let content = line;
    let original = raw;
    const quantityOnly = line.match(standaloneQuantity);
    if (quantityOnly) {
      // Rich-text clipboard exports can put the quantity and name on separate
      // lines, with blank lines between them. Never cross a section boundary or
      // consume another quantity/card that already specifies its own quantity.
      let nextIndex = index + 1;
      while (nextIndex < lines.length && !plainDecklistLine(lines[nextIndex]))
        nextIndex++;
      const next =
        nextIndex < lines.length ? plainDecklistLine(lines[nextIndex]) : "";
      if (
        next &&
        !next.startsWith("//") &&
        !sectionHeader(next) &&
        !standaloneQuantity.test(next) &&
        !cardLine(next).hasQuantity
      ) {
        content = `${quantityOnly[1]} ${next}`;
        original = lines.slice(index, nextIndex + 1).join("\n");
        index = nextIndex;
      }
    }
    const parsed = cardLine(content);
    // A DeckEntry must always be persistable. Keep malformed quantities in the
    // reviewable name/original instead of producing an entry that no repository
    // can save.
    const name = displayName(
      validQuantity(parsed.quantity, parsed.name) ? parsed.name : content,
    );
    const quantity = validQuantity(parsed.quantity, parsed.name)
      ? parsed.quantity
      : 1;
    const card = exactCard(name, cards);
    let inferred = section;
    if (!explicit && card) {
      if (card.type === "Legend") inferred = "legend";
      else if (card.type === "Battlefield") inferred = "battlefields";
      else if (card.type === "Rune") inferred = "runes";
    }
    entries.push({
      id: crypto.randomUUID(),
      section: inferred,
      quantity,
      name: card?.name ?? name,
      cardId: card?.id,
      original,
    });
  }
  return entries;
}
export function sectionIssue(
  entry: DeckEntry,
  card?: Card,
): string | undefined {
  if (!card) return "Carta sin reconocer";
  if (entry.section === "legend" && card.type !== "Legend")
    return "Esta carta no es una Legend";
  if (
    entry.section === "champion" &&
    (card.type !== "Unit" || card.supertype !== "Champion")
  )
    return "Esta carta no es una unidad Champion";
  if (entry.section === "battlefields" && card.type !== "Battlefield")
    return "Esta carta no es un Battlefield";
  if (entry.section === "runes" && card.type !== "Rune")
    return "Esta carta no es una Rune";
  if (
    entry.section === "main" &&
    ["Legend", "Rune", "Battlefield"].includes(card.type)
  )
    return "Revisa la sección de esta carta";
}
