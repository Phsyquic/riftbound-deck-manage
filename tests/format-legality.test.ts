import { describe, expect, it } from "vitest";
import type { Card, Deck, DeckEntry } from "../src/models/types";
import { validateStandardConstructed1v1 } from "../src/services/format-legality";

const card = (id: string, patch: Partial<Card> = {}): Card => ({ id, name: id, aliases: [id], type: "Spell", supertype: "", domains: ["Fury"], text: "", canonicalNameId: id, championTags: [], isSignature: false, setCode: "OGS", collectorNumber: 1, normalCollectorNumber: true, releasedAtByRegion: { EU: "2026-01-01" }, ...patch });
const entry = (id: string, section: DeckEntry["section"], quantity = 1): DeckEntry => ({ id: `${section}-${id}`, section, quantity, name: id, cardId: id, original: `${quantity} ${id}` });
function completeDeck(): { deck: Deck; cards: Card[] } {
  const legend = card("legend", { type: "Legend", domains: ["Fury"], championTags: ["Jinx"] });
  const champion = card("champion", { type: "Unit", supertype: "Champion", championTags: ["Jinx"] });
  const mains = Array.from({ length: 13 }, (_, i) => card(`main-${i}`));
  const rune = card("rune", { type: "Rune", domains: ["Fury"] });
  const fields = ["field-a", "field-b", "field-c"].map((id) => card(id, { type: "Battlefield", domains: [] }));
  const cards = [legend, champion, ...mains, rune, ...fields];
  return { cards, deck: { id: "deck", name: "Deck", legend: "legend", notes: "", sourceText: "", createdAt: "2026-11-24T00:00:00.000Z", updatedAt: "2026-11-24T00:00:00.000Z", entries: [entry("legend", "legend"), entry("champion", "champion"), ...mains.map((item) => entry(item.id, "main", 3)), entry("rune", "runes", 12), ...fields.map((item) => entry(item.id, "battlefields"))] } };
}
const event = { region: "EU", date: "2026-11-24", sideboardAllowed: true, eventAddendumId: "event", effectiveFrom: "2026-11-24", source: { title: "Event", url: "https://example.test/event" } };
describe("validador Standard Constructed 1v1", () => {
  it("declara legal solo un mazo completo con datos oficiales", () => { const { deck, cards } = completeDeck(); expect(validateStandardConstructed1v1(deck, cards, event).status).toBe("legal"); });
  it("cuenta el champion dentro de las 40 y las copias globales", () => { const { deck, cards } = completeDeck(); deck.entries.find((item) => item.section === "main")!.quantity = 4; const result = validateStandardConstructed1v1(deck, cards, event); expect(result.status).toBe("illegal"); expect(result.diagnostics.map((item) => item.ruleId)).toContain("CR-103.3b.copies"); });
  it("no declara legal sin metadatos de impresión", () => { const { deck, cards } = completeDeck(); delete cards[2].setCode; expect(validateStandardConstructed1v1(deck, cards, event).status).toBe("indeterminate"); });
  it("detecta baneos por la revisión inmutable", () => { const { deck, cards } = completeDeck(); cards[2] = { ...cards[2], name: "Called Shot" }; expect(validateStandardConstructed1v1(deck, cards, event).status).toBe("illegal"); });
  it("deja sideboard positivo indeterminado sin política de evento", () => { const { deck, cards } = completeDeck(); cards.push(card("side-card")); deck.entries.push(entry("side-card", "sideboard")); const result = validateStandardConstructed1v1(deck, cards, { region: "EU", date: "2026-11-24" }); expect(result.status).toBe("indeterminate"); expect(result.diagnostics.some((item) => item.ruleId === "TR-601.1c.sideboard")).toBe(true); });
  it("diagnostica domains, runes y battlefields", () => { const { deck, cards } = completeDeck(); cards[2] = { ...cards[2], domains: ["Chaos"] }; deck.entries.find((item) => item.section === "runes")!.quantity = 11; expect(validateStandardConstructed1v1(deck, cards, event).diagnostics.map((item) => item.ruleId)).toEqual(expect.arrayContaining(["CR-103.3c.domains", "CR-103.4.runes"])); });
});
