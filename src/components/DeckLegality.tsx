import type { Card, Deck } from "../models/types";
import { validateStandardConstructed1v1 } from "../services/format-legality";

export function DeckLegality({ deck, cards }: { deck: Deck; cards: Card[] }) {
  const result = validateStandardConstructed1v1(deck, cards);
  const errors = result.diagnostics.filter((item) => item.severity === "error");
  const unknown = result.diagnostics.filter((item) => item.severity === "unknown");
  const label = result.status === "legal" ? "Legal" : result.status === "illegal" ? "Ilegal" : "No determinable";
  return (
    <section className={`legality legality-${result.status}`} aria-label="Legalidad competitiva">
      <div><strong>Legalidad Standard 1v1: {label}</strong><span>Reglas {result.rulesVersion} · efectiva {result.effectiveFrom}</span></div>
      <p className="hint">Evaluación sin contexto de evento: indica región, fecha y addendum del torneo para reevaluar impresión y sideboard.</p>
      {errors.length > 0 && <div><h3>Infracciones confirmadas</h3><ul>{errors.map((item, index) => <li key={`${item.ruleId}-${item.entryId ?? index}`}>{item.message}</li>)}</ul></div>}
      {unknown.length > 0 && <div><h3>Datos pendientes</h3><ul>{unknown.map((item, index) => <li key={`${item.ruleId}-${item.entryId ?? index}`}>{item.message}</li>)}</ul></div>}
      {result.status !== "legal" && <p className="hint">Puedes guardar este mazo como borrador sin cambiar cartas automáticamente.</p>}
    </section>
  );
}
