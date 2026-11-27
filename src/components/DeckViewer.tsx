import { useEffect, useRef, useState } from "react";
import {
  Copy,
  Download,
  Grid2X2,
  FileText,
  Pencil,
  X,
  RefreshCw,
  HardDrive,
} from "lucide-react";
import {
  SECTIONS,
  SECTION_LABELS,
  type Card,
  type Deck,
  type DeckEntry,
} from "../models/types";
import { exactCard } from "../services/catalog";
import { deckToText, download } from "../services/backup";
import { loadCardImage } from "../services/images";
import { CardArtwork } from "./CardArtwork";
import { CardPreview } from "./CardPreview";
import { DeckLegality } from "./DeckLegality";

function CardDetail({
  entry,
  card,
  onClose,
}: {
  entry: DeckEntry;
  card?: Card;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="card-detail-dialog"
      aria-labelledby="card-detail-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <button
        className="icon-button detail-close"
        aria-label="Cerrar carta"
        onClick={onClose}
      >
        <X size={22} />
      </button>
      <CardArtwork card={card} name={entry.name} />
      <div>
        <span className="eyebrow">
          {SECTION_LABELS[entry.section]} · {entry.quantity}{" "}
          {entry.quantity === 1 ? "copia" : "copias"}
        </span>
        <h2 id="card-detail-title">{entry.name}</h2>
        <p>
          {card
            ? [card.type, ...card.domains].join(" · ")
            : "Carta pendiente de reconocimiento"}
        </p>
        {card?.text && <p className="card-rules">{card.text}</p>}
      </div>
    </dialog>
  );
}

export function DeckViewer({
  deck,
  cards,
  onEdit,
  onBack,
  onRefreshCatalog,
  catalogBusy,
  needsImageCatalog,
  cardProviderEnabled,
}: {
  deck: Deck;
  cards: Card[];
  onEdit: () => void;
  onBack: () => void;
  onRefreshCatalog: () => void;
  catalogBusy: boolean;
  needsImageCatalog: boolean;
  cardProviderEnabled: boolean;
}) {
  const [mode, setMode] = useState<"visual" | "text">("visual");
  const [selected, setSelected] = useState<DeckEntry | null>(null);
  const [message, setMessage] = useState("");
  const [downloading, setDownloading] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const resolve = (entry: DeckEntry) => exactCard(entry.name, cards);
  const imageCards = [
    ...new Map(
      deck.entries
        .map((e) => resolve(e))
        .filter((card): card is Card => Boolean(card?.imageUrl))
        .map((card) => [card.imageUrl!, card]),
    ).values(),
  ];
  async function saveImages() {
    setDownloading(true);
    let saved = 0;
    let failed = 0;
    for (const card of imageCards) {
      if (!mounted.current) break;
      try {
        const result = await loadCardImage(card.imageUrl!, card.printingId);
        if (result.cached) saved++;
        else failed++;
      } catch {
        failed++;
      }
      if (mounted.current)
        setMessage(
          `Imágenes guardadas: ${saved} de ${imageCards.length}${failed ? ` · ${failed} no disponibles` : ""}.`,
        );
    }
    if (mounted.current) setDownloading(false);
  }
  async function copyText() {
    try {
      await navigator.clipboard.writeText(deckToText(deck));
      setMessage("Decklist copiada al portapapeles.");
    } catch {
      setMessage(
        "No se pudo copiar. Puedes seleccionar el texto o descargar la decklist.",
      );
    }
  }
  return (
    <div className="deck-viewer">
      <div className="viewer-toolbar">
        <div
          className="view-switch"
          role="group"
          aria-label="Presentación del mazo"
        >
          <button
            aria-pressed={mode === "visual"}
            onClick={() => setMode("visual")}
          >
            <Grid2X2 size={18} /> Vista visual
          </button>
          <button
            aria-pressed={mode === "text"}
            onClick={() => setMode("text")}
          >
            <FileText size={18} /> Lista escrita
          </button>
        </div>
        <div className="viewer-actions">
          <button onClick={onBack}>Volver a biblioteca</button>
          <button className="primary" onClick={onEdit}>
            <Pencil size={17} /> Editar mazo
          </button>
        </div>
      </div>
      <div className="viewer-summary">
        <span>{deck.legend || "Sin leyenda"}</span>
        <span>
          {deck.entries.reduce((total, e) => total + e.quantity, 0)} cartas en
          total
        </span>
        <span>
          Modificado {new Date(deck.updatedAt).toLocaleDateString("es-ES")}
        </span>
      </div>
      {deck.notes && <p className="viewer-notes">{deck.notes}</p>}
      <DeckLegality deck={deck} cards={cards} />
      {message && (
        <p role="status" className="notice success">
          {message}
        </p>
      )}
      {mode === "visual" ? (
        <>
          {needsImageCatalog && cardProviderEnabled && (
            <div className="catalog-banner">
              <RefreshCw size={23} />
              <div>
                <strong>Prepara las ilustraciones de tu colección.</strong>
                <p>
                  Actualiza el catálogo para añadir las direcciones de las
                  imágenes de las cartas.
                </p>
              </div>
              <button disabled={catalogBusy} onClick={onRefreshCatalog}>
                {catalogBusy ? "Actualizando…" : "Cargar catálogo con imágenes"}
              </button>
            </div>
          )}
          <div className="visual-help">
            <p>
              Pulsa una carta para ampliarla. Las imágenes descargadas se
              guardan en este navegador.
            </p>
            <button
              disabled={
                downloading || !imageCards.length || !cardProviderEnabled
              }
              onClick={() => void saveImages()}
            >
              <HardDrive size={16} />
              {downloading
                ? "Guardando imágenes…"
                : !cardProviderEnabled
                  ? "Proveedor de imágenes desactivado"
                : "Guardar imágenes sin conexión"}
            </button>
          </div>
          <div className="section-stack">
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
                    <span className="muted">
                      {entries.length}{" "}
                      {entries.length === 1 ? "entrada" : "entradas"}
                    </span>
                  </div>
                  {entries.length ? (
                    <div className="visual-card-grid">
                      {entries.map((entry) => (
                        <div className="visual-card-item" key={entry.id}>
                        <CardPreview card={resolve(entry)} name={entry.name}>
                        <button
                          className="visual-card"
                          aria-label={`Vista previa de ${entry.name}, ${entry.quantity} copias`}
                        >
                          <span className="quantity-badge">
                            {entry.quantity}×
                          </span>
                          <CardArtwork
                            card={resolve(entry)}
                            name={entry.name}
                            remoteLoad={false}
                          />
                          <span className="visual-card-name">{entry.name}</span>
                        </button>
                        </CardPreview>
                        <button
                          className="text-button visual-card-detail"
                          onClick={() => setSelected(entry)}
                        >
                          Abrir detalles de {entry.name}
                        </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="empty-section">Sin cartas en esta sección.</p>
                  )}
                </section>
              );
            })}
          </div>
        </>
      ) : (
        <section className="panel written-deck">
          <div className="section-heading">
            <h2>Decklist en texto</h2>
            <div className="viewer-actions">
              <button onClick={() => void copyText()}>
                <Copy size={16} /> Copiar lista
              </button>
              <button
                onClick={() => download(deckToText(deck), `${deck.name}.txt`)}
              >
                <Download size={16} /> Descargar TXT
              </button>
            </div>
          </div>
          <div className="written-deck-list" aria-label="Decklist escrita">
            {SECTIONS.map((section) => {
              const entries = deck.entries.filter((entry) => entry.section === section);
              return entries.length ? (
                <section key={section}>
                  <h3>{SECTION_LABELS[section]}</h3>
                  {entries.map((entry) => (
                    <div key={entry.id} className="written-deck-entry">
                      <span>{entry.quantity}×</span>
                      <CardPreview card={resolve(entry)} name={entry.name}>
                        <button>{entry.name}</button>
                      </CardPreview>
                    </div>
                  ))}
                </section>
              ) : null;
            })}
          </div>
        </section>
      )}
      {selected && (
        <CardDetail
          entry={selected}
          card={resolve(selected)}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
