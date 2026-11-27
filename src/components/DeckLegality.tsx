import type { Card, Deck } from "../models/types";
import { useMemo, useState } from "react";
import { STANDARD_CONSTRUCTED_1V1_REVISIONS, validateStandardConstructed1v1, type EventLegalityContext } from "../services/format-legality";

export function DeckLegality({ deck, cards }: { deck: Deck; cards: Card[] }) {
  const [revisionVersion, setRevisionVersion] = useState(STANDARD_CONSTRUCTED_1V1_REVISIONS[0].rulesVersion);
  const [region, setRegion] = useState("");
  const [date, setDate] = useState("");
  const [sideboard, setSideboard] = useState<"unknown" | "allowed" | "denied">("unknown");
  const [addendumId, setAddendumId] = useState("");
  const [addendumUrl, setAddendumUrl] = useState("");
  const [addendumDate, setAddendumDate] = useState("");
  const revision = STANDARD_CONSTRUCTED_1V1_REVISIONS.find((item) => item.rulesVersion === revisionVersion) ?? STANDARD_CONSTRUCTED_1V1_REVISIONS[0];
  const event = useMemo<EventLegalityContext>(() => ({ region: region || undefined, eventDate: date || undefined, ...(sideboard === "unknown" ? {} : { sideboardAllowed: sideboard === "allowed", eventAddendum: addendumId && addendumUrl && addendumDate ? { id: addendumId, formatId: revision.formatId, effectiveFrom: addendumDate, source: { title: "Addendum del evento", url: addendumUrl } } : undefined }) }), [region, date, sideboard, addendumId, addendumUrl, addendumDate, revision.formatId]);
  const result = validateStandardConstructed1v1(deck, cards, event, revision);
  const errors = result.diagnostics.filter((item) => item.severity === "error");
  const unknown = result.diagnostics.filter((item) => item.severity === "unknown");
  const label = result.status === "legal" ? "Legal" : result.status === "illegal" ? "Ilegal" : "No determinable";
  return (
    <section className={`legality legality-${result.status}`} aria-label="Legalidad competitiva">
      <div><strong>Legalidad Standard 1v1: {label}</strong><span>Reglas {result.rulesVersion} · efectiva {result.effectiveFrom}</span></div>
      <fieldset className="legality-context"><legend>Contexto para reevaluar</legend><label>Revisión<select aria-label="Revisión de reglas" value={revisionVersion} onChange={(event) => setRevisionVersion(event.target.value)}>{STANDARD_CONSTRUCTED_1V1_REVISIONS.map((item) => <option key={item.rulesVersion} value={item.rulesVersion}>{item.rulesVersion} ({item.effectiveFrom})</option>)}</select></label><label>Región<input aria-label="Región del evento" value={region} onChange={(event) => setRegion(event.target.value)} placeholder="Ej. EU" /></label><label>Fecha del evento<input aria-label="Fecha del evento" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><label>Sideboard/addendum<select aria-label="Política de sideboard" value={sideboard} onChange={(event) => setSideboard(event.target.value as typeof sideboard)}><option value="unknown">Sin addendum confirmado</option><option value="allowed">Permitido por addendum</option><option value="denied">No permitido por addendum</option></select></label>{sideboard !== "unknown" && <><label>ID del addendum<input aria-label="ID del addendum" value={addendumId} onChange={(event) => setAddendumId(event.target.value)} /></label><label>Fuente del addendum<input aria-label="Fuente del addendum" type="url" value={addendumUrl} onChange={(event) => setAddendumUrl(event.target.value)} /></label><label>Vigente desde<input aria-label="Fecha efectiva del addendum" type="date" value={addendumDate} onChange={(event) => setAddendumDate(event.target.value)} /></label></>}</fieldset>
      {errors.length > 0 && <div><h3>Infracciones confirmadas</h3><ul>{errors.map((item, index) => <li key={`${item.ruleId}-${item.entryId ?? index}`}>{item.message}</li>)}</ul></div>}
      {unknown.length > 0 && <div><h3>Datos pendientes</h3><ul>{unknown.map((item, index) => <li key={`${item.ruleId}-${item.entryId ?? index}`}>{item.message}</li>)}</ul></div>}
      {result.status !== "legal" && <p className="hint">Puedes guardar este mazo como borrador sin cambiar cartas automáticamente.</p>}
    </section>
  );
}
