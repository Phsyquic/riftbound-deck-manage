import { Copy, Download, Pencil, Trash2, Layers3, Eye } from "lucide-react";
import type { Deck } from "../models/types";
const date = (value: string) =>
  new Date(value).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export function DeckCard({
  deck,
  onEdit,
  onView,
  onDuplicate,
  onDelete,
  onExport,
}: {
  deck: Deck;
  onEdit: () => void;
  onView: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onExport: () => void;
}) {
  const initial = (deck.legend || deck.name).slice(0, 1).toUpperCase();
  const hue =
    [...(deck.legend || deck.name)].reduce((n, c) => n + c.charCodeAt(0), 0) %
    360;
  return (
    <article className="deck-card panel">
      <div
        className="deck-art"
        style={{ "--card-hue": hue } as React.CSSProperties}
      >
        <span className="card-rune">{initial}</span>
        <span className="art-label">{deck.legend || "Sin leyenda"}</span>
        <Layers3 className="art-icon" size={70} />
      </div>
      <div className="deck-card-body">
        <button className="deck-title" onClick={onEdit}>
          {deck.name}
        </button>
        <div className="deck-meta">
          <span>
            {deck.entries
              .filter((e) => e.section === "main")
              .reduce((n, e) => n + e.quantity, 0)}{" "}
            cartas · Main Deck
          </span>
          <span>
            {deck.entries
              .filter((e) => e.section === "sideboard")
              .reduce((n, e) => n + e.quantity, 0)}{" "}
            side
          </span>
        </div>
        <p className="deck-notes">
          {deck.notes || "Un nuevo plan para tu próxima partida."}
        </p>
        <p className="card-date">Modificado {date(deck.updatedAt)}</p>
        <div className="card-actions">
          <button aria-label={`Ver mazo ${deck.name}`} onClick={onView}>
            <Eye size={15} /> Ver
          </button>
          <button onClick={onEdit}>
            <Pencil size={15} /> Editar
          </button>
          <div>
            <button
              className="icon-button"
              title="Duplicar mazo"
              aria-label={`Duplicar ${deck.name}`}
              onClick={onDuplicate}
            >
              <Copy size={16} />
            </button>
            <button
              className="icon-button"
              title="Exportar texto"
              aria-label={`Exportar ${deck.name}`}
              onClick={onExport}
            >
              <Download size={16} />
            </button>
            <button
              className="icon-button danger"
              title="Eliminar mazo"
              aria-label={`Eliminar ${deck.name}`}
              onClick={onDelete}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
