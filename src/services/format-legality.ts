import type { Card, Deck, DeckEntry, Section } from "../models/types";

export type LegalityStatus = "legal" | "illegal" | "indeterminate";
export interface RuleSource { title: string; url: string; }
export interface FormatRevision {
  formatId: "standard-constructed-1v1";
  rulesVersion: string;
  effectiveFrom: string;
  sources: readonly RuleSource[];
  standardSets: Readonly<Record<string, Readonly<Record<string, string>>>>;
  bannedOracleIds: readonly string[];
  bannedBattlefieldOracleIds: readonly string[];
}
export interface EventLegalityContext {
  eventDate?: string;
  region?: string;
  sideboardAllowed?: boolean;
  eventAddendum?: { id: string; formatId: string; effectiveFrom: string; source: RuleSource };
  championSwap?: { outgoingChampionEntryId: string; incomingEntryId: string };
}
export interface LegalityDiagnostic {
  ruleId: string; source: RuleSource; rulesVersion: string; severity: "error" | "unknown";
  section: Section | "global"; entryId: string | null; cardId: string | null; observed: unknown; message: string;
}
export interface LegalityResult { status: LegalityStatus; formatId: string; rulesVersion: string; effectiveFrom: string; diagnostics: LegalityDiagnostic[]; }

export const STANDARD_CONSTRUCTED_1V1_2026_11_23_2: FormatRevision = Object.freeze({
  formatId: "standard-constructed-1v1", rulesVersion: "2026-11-23.2", effectiveFrom: "2026-11-23",
  sources: Object.freeze([{ title: "Riftbound Rules Hub", url: "https://playriftbound.com/en-us/rules-hub/" }, { title: "Tournament Rules", url: "https://cmsassets.rgpub.io/sanity/files/dsfx7636/news_live/861752822d217edf37d9febaeaf77a7d924c1bb6.pdf" }]),
  standardSets: Object.freeze({ OGS: Object.freeze({}), OGN: Object.freeze({}), SFD: Object.freeze({}), UNL: Object.freeze({}), VEN: Object.freeze({}), RAD: Object.freeze({}) }),
  // E05 does not provide oracle IDs. An empty stable table deliberately produces
  // indeterminate results instead of deriving legality from display names.
  bannedOracleIds: Object.freeze([]), bannedBattlefieldOracleIds: Object.freeze([]),
});
export const STANDARD_CONSTRUCTED_1V1_REVISIONS: readonly FormatRevision[] = Object.freeze([STANDARD_CONSTRUCTED_1V1_2026_11_23_2]);

const source = (r: FormatRevision) => r.sources[0];
const norm = (s: string) => s.normalize("NFKC").replace(/[’‘]/g, "'").trim().toLocaleLowerCase();
const qty = (entries: DeckEntry[]) => entries.reduce((n, e) => n + e.quantity, 0);

export function validateStandardConstructed1v1(deck: Deck, cards: readonly Card[], event: EventLegalityContext = {}, revision = STANDARD_CONSTRUCTED_1V1_2026_11_23_2): LegalityResult {
  const diagnostics: LegalityDiagnostic[] = [];
  const byId = new Map(cards.map((c) => [c.id, c]));
  const entries = deck.entries;
  const globalObserved = { deckId: deck.id };
  const unknown = (ruleId: string, message: string, entry?: DeckEntry, observed: unknown = entry ? { name: entry.name, cardId: entry.cardId } : globalObserved) => diagnostics.push({ ruleId, source: source(revision), rulesVersion: revision.rulesVersion, severity: "unknown", section: entry?.section ?? "global", entryId: entry?.id ?? null, cardId: entry?.cardId ?? null, observed, message });
  const error = (ruleId: string, message: string, entry?: DeckEntry, observed: unknown = entry ? { name: entry.name, cardId: entry.cardId } : globalObserved) => diagnostics.push({ ruleId, source: source(revision), rulesVersion: revision.rulesVersion, severity: "error", section: entry?.section ?? "global", entryId: entry?.id ?? null, cardId: entry?.cardId ?? null, observed, message });
  const cardFor = (entry: DeckEntry) => entry.cardId ? byId.get(entry.cardId) : undefined;
  const section = (s: Section) => entries.filter((e) => e.section === s);
  const legends = section("legend"), champions = section("champion"), main = section("main"), runes = section("runes"), fields = section("battlefields"), side = section("sideboard");
  if (legends.length !== 1 || qty(legends) !== 1) error("CR-103.2.legend", "El mazo debe incluir exactamente una Champion Legend.", undefined, qty(legends));
  const legend = legends.length === 1 ? cardFor(legends[0]) : undefined;
  if (legends.length === 1 && !legend) unknown("CR-103.2.legend", "No se puede identificar la Legend; vincula o corrige la carta.", legends[0]);
  else if (legend && norm(legend.type) !== "legend") error("CR-103.2.legend", "El mazo debe incluir exactamente una Champion Legend.", legends[0]);
  else if (legend && !legend.championTags?.length) unknown("CR-103.2.legend-tag", "Faltan metadatos oficiales de Champion tag para validar la Legend.", legends[0]);
  if (champions.length !== 1 || qty(champions) !== 1) error("CR-103.3a.champion", "El Chosen Champion debe ser una única unidad Champion.", undefined, qty(champions));
  const champion = champions.length === 1 ? cardFor(champions[0]) : undefined;
  if (champions.length === 1 && !champion) unknown("CR-103.3a.champion", "No se puede identificar el Chosen Champion; vincula o corrige la carta.", champions[0]);
  else if (champion && (norm(champion.type) !== "unit" || norm(champion.supertype) !== "champion")) error("CR-103.3a.champion", "El Chosen Champion debe ser una unidad Champion con el tag de tu Legend.", champions[0]);
  if (legend?.championTags && champion) {
    if (!champion.championTags) unknown("CR-103.3a.champion-tag", "Falta el Champion tag oficial de la unidad.", champions[0]);
    else if (!champion.championTags.some((tag) => legend.championTags!.includes(tag))) error("CR-103.3a.champion-tag", "El Chosen Champion debe tener el tag de tu Legend.", champions[0]);
  }
  const mainTotal = qty(main) + qty(champions);
  if (mainTotal !== 40) error("TR-constructed.main-size", `El Main Deck debe tener 40 cartas contando el Chosen Champion; ahora tiene ${mainTotal}.`, undefined, mainTotal);
  const identity = legend?.domains;
  const allCardEntries = entries.filter((e) => e.section !== "legend");
  for (const entry of allCardEntries) {
    const card = cardFor(entry);
    if (!card) { unknown("data.card-identity", "No se puede verificar esta carta sin una identidad estable; vincula o corrige la carta.", entry); continue; }
    const canon = card.canonicalNameId;
    if (!canon) unknown("CR-132.canonical-name", "Falta la equivalencia oficial de nombre para contar versiones e idiomas.", entry);
    if (entry.section === "main" || entry.section === "champion" || entry.section === "sideboard") {
      if (!identity) unknown("CR-103.3c.domains", "No se puede validar dominios sin una Legend identificada.", entry);
      else if (card.domains.length && !card.domains.every((domain) => identity.includes(domain))) {
        const exception = card.domainException;
        if (!exception) error("CR-103.3c.domains", `“${card.name}” requiere ${card.domains.join(", ")}; la identidad de tu Legend es ${identity.join(", ")}.`, entry);
        else if (exception.rulesVersion !== revision.rulesVersion || !exception.allowedDomains.length || !card.domains.every((domain) => exception.allowedDomains.includes(domain))) unknown("CR-103.2b.6.domain-exception", "La excepción de dominios no tiene una autorización oficial completa para esta carta y revisión.", entry);
      }
    }
    const banned = revision.bannedOracleIds.includes(card.id);
    const bannedField = revision.bannedBattlefieldOracleIds.includes(card.id);
    if (banned || (entry.section === "battlefields" && bannedField)) error("CR-103.3e.banned", `“${card.name}” está prohibida en Standard Constructed desde ${revision.effectiveFrom}.`, entry);
    if (!revision.bannedOracleIds.length && !revision.bannedBattlefieldOracleIds.length) unknown("CR-103.3e.banned-data", "Falta la tabla oficial de baneos por oracle ID para esta revisión.", entry);
    if (!card.setCode || !card.releasedAtByRegion || !event.region || !event.eventDate) unknown("TR-601.printing", "No se puede confirmar la elegibilidad de esta impresión: faltan set, región o fecha verificables.", entry);
    else {
      const evidence = card.reprintEvidence;
      const directStandardSet = Boolean(revision.standardSets[card.setCode]);
      const eligibleSet = directStandardSet ? { setCode: card.setCode, releasedAtByRegion: card.releasedAtByRegion } : evidence?.rulesVersion === revision.rulesVersion && evidence.canonicalNameId === card.canonicalNameId && revision.standardSets[evidence.setCode] ? evidence : undefined;
      if (!eligibleSet) {
        if (!revision.standardSets[card.setCode] && evidence) unknown("TR-601.reprint", `No se puede confirmar la equivalencia oficial de reimpresión de “${card.name}”.`, entry);
        else error("TR-601.printing", `No se puede usar “${card.name}”: su set no es elegible para este formato/evento.`, entry);
      } else if (!directStandardSet && !evidence) unknown("TR-601.collector", `No se puede confirmar la elegibilidad de “${card.name}”: falta evidencia de numeración normal o equivalencia oficial.`, entry);
      else { const release = eligibleSet.releasedAtByRegion[event.region]; if (!release) unknown("TR-601.region", "No hay fecha oficial de lanzamiento para la región del evento.", entry); else if (release > event.eventDate) error("TR-601.region", `No se puede usar “${card.name}”: aún no estaba lanzada en la región del evento.`, entry); }
    }
  }
  const copies = new Map<string, { total: number; entries: DeckEntry[] }>();
  for (const entry of [...main, ...champions, ...side]) { const card = cardFor(entry); const key = card?.canonicalNameId; if (key) { const old = copies.get(key) ?? { total: 0, entries: [] }; old.total += entry.quantity; old.entries.push(entry); copies.set(key, old); } }
  for (const copy of copies.values()) if (copy.total > 3) error("CR-103.3b.copies", `“${cardFor(copy.entries[0])?.name ?? copy.entries[0].name}” suma ${copy.total} copias; el máximo es 3 contando Champion y sideboard.`, copy.entries[0], copy.total);
  const signatures = allCardEntries.filter((e) => cardFor(e)?.isSignature);
  if (allCardEntries.some((e) => cardFor(e) && cardFor(e)!.isSignature === undefined)) unknown("CR-103.3d.signature", "Falta la clasificación oficial Signature para una o más cartas.");
  if (qty(signatures) > 3) error("CR-103.3d.signature", "Las Signature deben sumar como máximo 3 y coincidir con el tag de la Legend.");
  for (const entry of signatures) { const card = cardFor(entry)!; if (!legend?.championTags || !card.championTags) unknown("CR-103.3d.signature-tag", "Falta el tag oficial para validar Signature.", entry); else if (!card.championTags.some((tag) => legend.championTags!.includes(tag))) error("CR-103.3d.signature-tag", "Las Signature deben coincidir con el tag de la Legend.", entry); }
  if (qty(runes) !== 12) error("CR-103.4.runes", "El Rune Deck debe tener 12 Runes compatibles con la identidad de dominios.", undefined, qty(runes));
  for (const entry of runes) { const card = cardFor(entry); if (card && (norm(card.type) !== "rune" || (identity && card.domains.length && !card.domains.every((d) => identity.includes(d))))) error("CR-103.4.runes", "El Rune Deck debe tener 12 Runes compatibles con la identidad de dominios.", entry); }
  if (qty(fields) !== 3 || new Set(fields.map((e) => cardFor(e)?.canonicalNameId ?? norm(e.name))).size !== 3) error("CR-103.5.battlefields", "Debes registrar 3 Battlefields de nombres distintos.", undefined, qty(fields));
  for (const entry of fields) { const card = cardFor(entry); if (card && (norm(card.type) !== "battlefield" || (identity && card.domains.length && !card.domains.every((d) => identity.includes(d))))) error("CR-103.5.battlefields", "Los Battlefields deben ser compatibles y tener el tipo correcto.", entry); }
  if (qty(side)) { const addendum = event.eventAddendum; if (event.sideboardAllowed === undefined) unknown("TR-601.1c.sideboard", `No se conoce si este evento permite sideboard; no se puede evaluar ${qty(side)} cartas.`); else if (!addendum || !event.eventDate) unknown("TR-601.1c.sideboard", "Falta el addendum versionado y la fecha del evento para validar el sideboard."); else if (addendum.formatId !== revision.formatId || !addendum.id || !addendum.source?.url || !addendum.effectiveFrom) error("TR-601.1c.addendum", "El addendum no corresponde al formato o no contiene evidencia oficial completa."); else if (addendum.effectiveFrom > event.eventDate) error("TR-601.1c.addendum", "El addendum aún no era efectivo en la fecha del evento."); else if (!event.sideboardAllowed) error("TR-601.1c.sideboard", "Este evento no permite sideboard."); else if (qty(side) > 10) error("TR-601.1c.sideboard", `El sideboard del evento permite hasta 10 cartas válidas de Main Deck; ahora tiene ${qty(side)}.`); }
  if (event.sideboardAllowed) for (const entry of side) { const card = cardFor(entry); if (card && (!["unit", "gear", "spell"].includes(norm(card.type)) || (norm(card.type) === "unit" && norm(card.supertype) === "champion" && (!legend?.championTags || !card.championTags?.some((tag) => legend.championTags!.includes(tag)))))) error("TR-601.1c.sideboard-card", "El sideboard solo admite cartas válidas de Main Deck y Champion compatibles.", entry); }
  if (event.championSwap) {
    const outgoing = champions.find((entry) => entry.id === event.championSwap!.outgoingChampionEntryId);
    const incoming = entries.find((entry) => entry.id === event.championSwap!.incomingEntryId);
    const candidate = incoming ? cardFor(incoming) : undefined;
    if (!outgoing || !incoming || !candidate || !["main", "sideboard"].includes(incoming.section) || incoming.quantity < 1 || norm(candidate.type) !== "unit" || norm(candidate.supertype) !== "champion" || !legend?.championTags || !candidate.championTags?.some((tag) => legend.championTags!.includes(tag)) || (identity && candidate.domains.some((domain) => !identity.includes(domain)))) error("TR-601.1c.4.champion-swap", "El intercambio debe ser 1:1 por una unidad Champion compatible de Main Deck o sideboard; Legend, Runes y Battlefields no cambian.", incoming, { outgoingChampionEntryId: event.championSwap.outgoingChampionEntryId, incomingEntryId: event.championSwap.incomingEntryId });
  }
  const status: LegalityStatus = diagnostics.some((d) => d.severity === "error") ? "illegal" : diagnostics.some((d) => d.severity === "unknown") ? "indeterminate" : "legal";
  return { status, formatId: revision.formatId, rulesVersion: revision.rulesVersion, effectiveFrom: revision.effectiveFrom, diagnostics };
}
