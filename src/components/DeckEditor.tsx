import { useMemo, useRef, useState } from "react";
import { Check, Plus, Save, Trash2, AlertTriangle } from "lucide-react";
import {
  SECTIONS,
  SECTION_LABELS,
  type Card,
  type Deck,
  type DeckEntry,
} from "../models/types";
import { exactCard, suggestCards } from "../services/catalog";
import { sectionIssue } from "../services/parser";
import { CardPreview } from "./CardPreview";
function EntryRow({
  entry,
  cards,
  update,
  remove,
}: {
  entry: DeckEntry;
  cards: Card[];
  update: (patch: Partial<DeckEntry>) => void;
  remove: () => void;
}) {
  const card = cards.find((c) => c.id === entry.cardId) ?? exactCard(entry.name, cards);
  const issue = sectionIssue(entry, card);
  const suggestions = useMemo(
    () => (!card ? suggestCards(entry.name, cards) : []),
    [entry.name, card, cards],
  );
  return (
    <div className={`entry ${issue ? "unresolved" : ""}`}>
      <div className="entry-fields">
        <input
          aria-label={`Cantidad de ${entry.name || "carta"}`}
          type="number"
          min="1"
          max="999"
          value={entry.quantity || ""}
          onChange={(e) => update({ quantity: Number(e.target.value) })}
        />
        <CardPreview card={card} name={entry.name}>
          <input
            aria-label="Nombre de carta"
            value={entry.name}
            list="card-names"
            onChange={(e) =>
              update({
                name: e.target.value,
                cardId: exactCard(e.target.value, cards)?.id,
              })
            }
            placeholder="Nombre de la carta"
          />
        </CardPreview>
        <select
          aria-label={`Sección de ${entry.name || "carta"}`}
          value={entry.section}
          onChange={(e) =>
            update({ section: e.target.value as DeckEntry["section"] })
          }
        >
          {SECTIONS.map((s) => (
            <option key={s} value={s}>
              {SECTION_LABELS[s]}
            </option>
          ))}
        </select>
        <span
          className={issue ? "warning-icon" : "success-icon"}
          title={issue || "Nombre reconocido"}
        >
          {issue ? <AlertTriangle size={17} /> : <Check size={17} />}
        </span>
        <button
          className="icon-button danger"
          aria-label={`Quitar ${entry.name || "carta"}`}
          onClick={remove}
        >
          <Trash2 size={16} />
        </button>
      </div>
      {issue && (
        <div className="entry-feedback">
          <span>{issue}.</span>
          {suggestions.length > 0 && (
            <>
              <span> ¿Querías decir…?</span>
              {suggestions.map((c) => (
                <button
                  key={c.id}
                  onClick={() => update({ name: c.name, cardId: c.id })}
                >
                  {c.name}
                </button>
              ))}
            </>
          )}
        </div>
      )}
      {entry.original &&
        entry.original.trim() !== `${entry.quantity} ${entry.name}` && (
          <small className="original">Original: {entry.original}</small>
        )}
    </div>
  );
}
export function DeckEditor({
  initial,
  cards,
  onSave,
  onCancel,
}: {
  initial: Deck;
  cards: Card[];
  onSave: (deck: Deck) => Promise<void>;
  onCancel: () => void;
}) {
  const [deck, setDeck] = useState<Deck>(() => ({
    ...initial,
    entries: initial.entries.map((e) => ({
      ...e,
      cardId: exactCard(e.name, cards)?.id,
    })),
  }));
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");
  const nameInput = useRef<HTMLInputElement>(null);
  const issues = deck.entries.filter((e) =>
    sectionIssue(
      e,
      cards.find((c) => c.id === e.cardId),
    ),
  );
  const invalid = deck.entries.some(
    (e) =>
      !Number.isInteger(e.quantity) ||
      e.quantity < 1 ||
      e.quantity > 999 ||
      !e.name.trim(),
  );
  function changeEntries(entries: DeckEntry[]) {
    setDeck((d) => ({ ...d, entries }));
    setAcknowledged(false);
  }
  async function save() {
    if (!deck.name.trim()) {
      setNameError("Introduce un nombre para el mazo");
      nameInput.current?.focus();
      return;
    }
    setNameError("");
    setBusy(true);
    setError("");
    try {
      await onSave(deck);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="editor-layout">
      <div className="section-stack">
        <datalist id="card-names">
          {cards.map((c) => (
            <option key={c.id} value={c.name} />
          ))}
        </datalist>
        {issues.length > 0 && (
          <div className="notice warning">
            <AlertTriangle size={19} />
            <span>
              <strong>
                {issues.length}{" "}
                {issues.length === 1 ? "carta necesita" : "cartas necesitan"}{" "}
                revisión.
              </strong>{" "}
              Corrige los nombres o conserva explícitamente las entradas
              pendientes.
            </span>
          </div>
        )}
        {SECTIONS.map((section) => {
          const entries = deck.entries.filter((e) => e.section === section);
          return (
            <section
              key={section}
              className={`panel deck-section section-${section}`}
            >
              <div className="section-heading">
                <h2>
                  <span className="section-marker" />
                  {SECTION_LABELS[section]}
                  <span className="count">
                    {entries.reduce((sum, e) => sum + e.quantity, 0)}
                  </span>
                </h2>
                <button
                  className="text-button"
                  onClick={() =>
                    changeEntries([
                      ...deck.entries,
                      {
                        id: crypto.randomUUID(),
                        section,
                        quantity: 1,
                        name: "",
                        original: "",
                      },
                    ])
                  }
                >
                  <Plus size={16} /> Añadir carta
                </button>
              </div>
              {entries.length ? (
                entries.map((entry) => (
                  <EntryRow
                    key={entry.id}
                    entry={entry}
                    cards={cards}
                    update={(patch) =>
                      changeEntries(
                        deck.entries.map((e) =>
                          e.id === entry.id ? { ...e, ...patch } : e,
                        ),
                      )
                    }
                    remove={() =>
                      changeEntries(
                        deck.entries.filter((e) => e.id !== entry.id),
                      )
                    }
                  />
                ))
              ) : (
                <p className="empty-section">
                  Todavía no hay cartas en esta sección.
                </p>
              )}
            </section>
          );
        })}
      </div>
      <aside className="panel deck-details">
        <span className="eyebrow">DETALLES DEL MAZO</span>
        <h2>Dale un lugar en tu colección.</h2>
        <label htmlFor="deck-name">Nombre del mazo</label>
        <input
          id="deck-name"
          ref={nameInput}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? "deck-name-error" : undefined}
          placeholder="Ej. Jinx · Caos en Zaun"
          maxLength={160}
          value={deck.name}
          onChange={(e) => {
            const name = e.target.value;
            setDeck({ ...deck, name });
            if (name.trim()) setNameError("");
          }}
        />
        {nameError && (
          <p id="deck-name-error" className="notice error" role="alert">
            {nameError}
          </p>
        )}
        <label htmlFor="deck-notes">Notas</label>
        <textarea
          id="deck-notes"
          placeholder="Ideas, cambios pendientes, versión…"
          rows={5}
          value={deck.notes}
          onChange={(e) => setDeck({ ...deck, notes: e.target.value })}
        />
        <div className="detail-summary">
          <span>Cartas en total</span>
          <strong>{deck.entries.reduce((n, e) => n + e.quantity, 0)}</strong>
        </div>
        <p className="hint">
          Se comprueban nombres y tipos de carta. Este MVP no certifica la
          legalidad del mazo.
        </p>
        {issues.length > 0 && (
          <label className="checkbox">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
            />
            <span>
              He revisado las advertencias y quiero guardar las cartas
              pendientes tal como están.
            </span>
          </label>
        )}
        {invalid && (
          <p className="notice error">
            Cada carta necesita un nombre y una cantidad entera entre 1 y 999.
          </p>
        )}
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        <button
          className="primary full"
          disabled={
            busy ||
            !deck.entries.length ||
            invalid ||
            (issues.length > 0 && !acknowledged)
          }
          onClick={() => void save()}
        >
          <Save size={18} />
          {busy ? "Guardando…" : "Guardar mazo"}
        </button>
        <button className="full" disabled={busy} onClick={onCancel}>
          Cancelar
        </button>
        <details>
          <summary>Texto de origen</summary>
          <pre className="source-text">
            {deck.sourceText || "Mazo creado manualmente."}
          </pre>
        </details>
      </aside>
    </div>
  );
}
