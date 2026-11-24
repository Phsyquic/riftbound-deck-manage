import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Archive,
  BookOpen,
  Check,
  Database,
  Download,
  FilePlus2,
  FolderOpen,
  HardDrive,
  Layers3,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { db } from "./services/database";
import { refreshCatalog } from "./services/catalog";
import { parseDecklist } from "./services/parser";
import { deckRepository, emptyDeck } from "./services/decks";
import {
  deckToText,
  download,
  exportBackup,
  importBackup,
  parseBackup,
} from "./services/backup";
import type { Backup, Deck } from "./models/types";
import { ImportPanel } from "./components/ImportPanel";
import { DeckEditor } from "./components/DeckEditor";
import { DeckViewer } from "./components/DeckViewer";
import { DeckCard } from "./components/DeckCard";
import { ConfirmDialog } from "./components/ConfirmDialog";
type View = "library" | "import" | "editor" | "storage" | "viewer";
export default function App() {
  const [view, setView] = useState<View>("library");
  const [draft, setDraft] = useState<Deck | null>(null);
  const [viewedId, setViewedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [notice, setNotice] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);
  const [catalogBusy, setCatalogBusy] = useState(false);
  const [deleteDeck, setDeleteDeck] = useState<Deck | null>(null);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [discardTarget, setDiscardTarget] = useState<View | null>(null);
  const [persistent, setPersistent] = useState<boolean | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [dbError, setDbError] = useState("");
  const cards = useLiveQuery(() => db.cards.toArray(), [], []);
  const decks = useLiveQuery(
    () => db.decks.orderBy("updatedAt").reverse().toArray(),
    [],
    [],
  );
  const meta = useLiveQuery(() => db.meta.get("catalog"));
  const viewedDeck = decks.find((deck) => deck.id === viewedId);
  const backupInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    void db
      .open()
      .catch(() =>
        setDbError(
          "No se pudo abrir IndexedDB. Comprueba los permisos de almacenamiento del navegador.",
        ),
      );
    void navigator.storage?.persisted?.().then(setPersistent);
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    if (view !== "editor" && view !== "import") return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [view]);
  async function action(fn: () => Promise<unknown>, success: string) {
    try {
      await fn();
      setNotice({ text: success });
    } catch (e) {
      setNotice({
        text:
          e instanceof Error ? e.message : "No se pudo completar la operación.",
        error: true,
      });
    }
  }
  async function updateCatalog(includeImages = false) {
    setCatalogBusy(true);
    await action(async () => {
      await refreshCatalog({ includeImages });
    }, "Catálogo descargado y guardado para usar sin conexión.");
    setCatalogBusy(false);
  }
  function navigate(target: View) {
    if (view === target) return;
    if (view === "editor" || view === "import") setDiscardTarget(target);
    else setView(target);
  }
  function edit(deck: Deck) {
    setDraft(deck);
    setView("editor");
  }
  async function readBackup(file?: File) {
    if (!file) return;
    try {
      if (file.size > 25 * 1024 * 1024)
        throw new Error("La copia supera el límite de 25 MB.");
      setBackup(parseBackup(await file.text()));
    } catch (e) {
      setNotice({
        text: e instanceof Error ? e.message : "No se pudo leer la copia.",
        error: true,
      });
    }
  }
  const filtered = decks
    .filter((d) =>
      `${d.name} ${d.legend} ${d.notes}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : b.updatedAt.localeCompare(a.updatedAt),
    );
  const titles: Record<View, string> = {
    library: "Mi biblioteca",
    import: "Importar decklist",
    editor: "Revisar mazo",
    storage: "Datos y copias",
    viewer: viewedDeck?.name ?? "Ver mazo",
  };
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate("library");
          }}
        >
          <span className="brand-icon">
            <Zap fill="currentColor" size={25} />
          </span>
          <span>
            RIFTBOUND<small>DECK MANAGER</small>
          </span>
        </a>
        <span className="nav-label">TU ESPACIO</span>
        <nav>
          <button
            className={
              view === "library" || view === "editor" || view === "viewer"
                ? "selected"
                : ""
            }
            onClick={() => navigate("library")}
          >
            <Layers3 size={19} /> Mi biblioteca{" "}
            <span className="nav-count">{decks.length}</span>
          </button>
          <button
            className={view === "import" ? "selected" : ""}
            onClick={() => navigate("import")}
          >
            <FilePlus2 size={19} /> Importar decklist
          </button>
          <button
            className={view === "storage" ? "selected" : ""}
            onClick={() => navigate("storage")}
          >
            <Archive size={19} /> Datos y copias
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="local-badge">
            <HardDrive size={18} />
            <div>
              Tu colección es tuya<small>Guardada en este navegador</small>
            </div>
          </div>
          <div className="sidebar-foot">
            <span className={`status-dot ${online ? "" : "offline"}`} />
            {online ? "Modo local" : "Sin conexión"}
            <span>MVP 1.0</span>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <span>
            Tu espacio <span className="breadcrumb-divider">/</span>{" "}
            <strong>{titles[view]}</strong>
          </span>
          <span className="private-label">
            <ShieldCheck size={16} /> Local y privado
          </span>
        </header>
        <main>
          {dbError && (
            <div className="notice error" role="alert">
              {dbError}
            </div>
          )}
          {notice && (
            <div
              className={`notice ${notice.error ? "error" : "success"}`}
              role={notice.error ? "alert" : "status"}
            >
              <span>{notice.text}</span>
              <button
                className="icon-button"
                aria-label="Cerrar aviso"
                onClick={() => setNotice(null)}
              >
                <X size={17} />
              </button>
            </div>
          )}
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                {view === "library"
                  ? "PREPARA TU PRÓXIMA JUGADA"
                  : "RIFTBOUND DECK MANAGER"}
              </span>
              <h1>
                {titles[view]}
                <span className="gold-dot">.</span>
              </h1>
              <p>
                {view === "library"
                  ? "Tus ideas, tus cartas, tus mazos. Todo en un mismo lugar."
                  : view === "import"
                    ? "Del texto o la imagen a un mazo listo para revisar."
                    : view === "editor"
                      ? "Comprueba cada carta. El mazo se guarda cuando tú lo decides."
                      : view === "viewer"
                        ? "Explora tus cartas o consulta la decklist completa."
                        : "Controla tu catálogo local y protege tu colección."}
              </p>
            </div>
            {view === "library" && (
              <button className="primary" onClick={() => setView("import")}>
                <Plus size={18} /> Importar mazo
              </button>
            )}
          </div>
          {(view === "library" || view === "import") && !meta && (
            <div className="catalog-banner">
              <Database size={24} />
              <div>
                <strong>Primero, conecta tus cartas.</strong>
                <p>
                  Descarga el catálogo de RiftHunt una vez para reconocer
                  nombres sin conexión.
                </p>
              </div>
              <button
                disabled={catalogBusy}
                onClick={() => void updateCatalog()}
              >
                <Download size={16} />
                {catalogBusy ? "Descargando…" : "Descargar catálogo"}
              </button>
            </div>
          )}
          {view === "library" && (
            <>
              <div className="library-toolbar">
                <div className="library-tab">
                  <Layers3 size={18} /> Todos los mazos{" "}
                  <span className="count">{decks.length}</span>
                </div>
                <div className="library-filters">
                  <div className="search-field">
                    <Search size={18} />
                    <input
                      aria-label="Buscar mazos"
                      placeholder="Buscar mazo o leyenda…"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                  <select
                    aria-label="Ordenar mazos"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option value="recent">Más recientes</option>
                    <option value="name">Nombre A–Z</option>
                  </select>
                </div>
              </div>
              {filtered.length > 0 ? (
                <div className="deck-grid">
                  {filtered.map((deck) => (
                    <DeckCard
                      key={deck.id}
                      deck={deck}
                      onEdit={() => edit(deck)}
                      onView={() => {
                        setViewedId(deck.id);
                        setView("viewer");
                      }}
                      onDuplicate={() =>
                        void action(
                          () => deckRepository.duplicate(deck),
                          "Mazo duplicado.",
                        )
                      }
                      onDelete={() => setDeleteDeck(deck)}
                      onExport={() =>
                        download(deckToText(deck), `${deck.name}.txt`)
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-library">
                  <div className="empty-art">
                    <div className="mini-card left" />
                    <div className="mini-card center">
                      <Zap size={37} />
                    </div>
                    <div className="mini-card right" />
                  </div>
                  <span className="eyebrow">
                    {query
                      ? "SIGUE BUSCANDO"
                      : "EL COMIENZO DE UNA BUENA COLECCIÓN"}
                  </span>
                  <h2>
                    {query
                      ? "No encontramos ese mazo"
                      : "Tu próxima estrategia empieza aquí"}
                  </h2>
                  <p>
                    {query
                      ? "Prueba otro nombre, leyenda o una palabra de tus notas."
                      : "Importa tu primera decklist desde texto o una imagen.\nNosotros ordenamos las cartas; tú decides la jugada."}
                  </p>
                  <div className="empty-actions">
                    <button
                      className="primary"
                      onClick={() => setView("import")}
                    >
                      <Plus size={18} /> Importar mi primer mazo
                    </button>
                    <button onClick={() => edit(emptyDeck())}>
                      <FolderOpen size={17} /> Crear manualmente
                    </button>
                  </div>
                  <div className="empty-features">
                    <span>
                      <Check size={15} /> OCR en tu ordenador
                    </span>
                    <span>
                      <Check size={15} /> Sin cuentas
                    </span>
                    <span>
                      <Check size={15} /> Disponible sin conexión
                    </span>
                  </div>
                </div>
              )}
              <div className="library-footer">
                <span>
                  <HardDrive size={15} /> Almacenamiento local · IndexedDB
                </span>
                <button
                  className="text-button"
                  onClick={() => navigate("storage")}
                >
                  Gestionar copias de seguridad
                </button>
              </div>
            </>
          )}
          {view === "import" && (
            <ImportPanel
              onCancel={() => navigate("library")}
              onReview={(text) => {
                const entries = parseDecklist(text, cards);
                if (!entries.length) {
                  setNotice({
                    text: "No hay cartas en el texto. Añade al menos una carta.",
                    error: true,
                  });
                  return;
                }
                edit({ ...emptyDeck(), entries, sourceText: text });
              }}
            />
          )}
          {view === "viewer" && viewedDeck && (
            <DeckViewer
              key={viewedDeck.id}
              deck={viewedDeck}
              cards={cards}
              onEdit={() => edit(viewedDeck)}
              onBack={() => setView("library")}
              onRefreshCatalog={() => void updateCatalog(true)}
              catalogBusy={catalogBusy}
              needsImageCatalog={meta?.imageVersion !== 1}
            />
          )}
          {view === "editor" && draft && (
            <DeckEditor
              key={draft.id}
              initial={draft}
              cards={cards}
              onCancel={() => navigate("library")}
              onSave={async (deck) => {
                await deckRepository.save(deck);
                setView("library");
                setDraft(null);
                setNotice({ text: "Mazo guardado en tu biblioteca." });
              }}
            />
          )}
          {view === "storage" && (
            <div className="storage-grid">
              <section className="panel settings-panel">
                <Database className="gold" size={26} />
                <h2>Catálogo de cartas</h2>
                <p>
                  Una copia completa de los nombres y datos de RiftHunt,
                  disponible en tu navegador.
                </p>
                <div className="settings-value">
                  {meta ? meta.count.toLocaleString("es-ES") : "—"}
                  <span>cartas únicas disponibles</span>
                </div>
                <p className="hint">
                  {meta
                    ? `Última descarga: ${new Date(meta.updatedAt).toLocaleString("es-ES")}`
                    : "Todavía no has descargado el catálogo."}
                </p>
                <button
                  disabled={catalogBusy}
                  onClick={() => void updateCatalog()}
                >
                  <RefreshCw size={17} />
                  {catalogBusy
                    ? "Descargando…"
                    : meta
                      ? "Actualizar catálogo"
                      : "Descargar catálogo"}
                </button>
                <p className="hint">
                  Máximo una descarga cada 24 horas. Las ilustraciones se
                  guardan por separado al abrir la vista visual de un mazo.
                </p>
                <a
                  href="https://rifthunt.com/api/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Fuente: RiftHunt API
                </a>
              </section>
              <section className="panel settings-panel">
                <Archive className="gold" size={26} />
                <h2>Copias de seguridad</h2>
                <p>
                  Exporta todos tus mazos, notas y fechas a un único archivo
                  JSON. Guárdalo donde prefieras.
                </p>
                <div className="settings-value">
                  {decks.length}
                  <span>mazos en tu colección</span>
                </div>
                <div className="stack-actions">
                  <button
                    className="primary"
                    onClick={() =>
                      void action(exportBackup, "Copia JSON exportada.")
                    }
                  >
                    <Download size={17} /> Exportar colección JSON
                  </button>
                  <button onClick={() => backupInput.current?.click()}>
                    <Upload size={17} /> Importar colección JSON
                  </button>
                </div>
                <p className="hint">
                  La importación añade mazos. Si un identificador ya existe, se
                  crea una copia sin sobrescribir el original. El catálogo se
                  descarga por separado.
                </p>
              </section>
              <section className="panel settings-panel storage-wide">
                <HardDrive className="gold" size={25} />
                <div>
                  <h2>Almacenamiento en este ordenador</h2>
                  <p>
                    Los datos persisten al cerrar la aplicación. Usa siempre{" "}
                    <strong>http://localhost:5173</strong> y el mismo perfil del
                    navegador.
                  </p>
                  <p className="hint">
                    Borrar los datos del navegador también borra los mazos. Las
                    copias JSON permiten recuperarlos.{" "}
                    {persistent
                      ? "El navegador ha concedido almacenamiento persistente."
                      : "Puedes solicitar protección frente a la limpieza automática del navegador."}
                  </p>
                </div>
                <button
                  disabled={persistent === true}
                  onClick={() =>
                    void action(async () => {
                      const result = await navigator.storage?.persist?.();
                      setPersistent(Boolean(result));
                      if (!result)
                        throw new Error(
                          "El navegador no ha concedido la persistencia. Los mazos siguen en IndexedDB; mantén tus copias JSON.",
                        );
                    }, "Almacenamiento persistente concedido.")
                  }
                >
                  <ShieldCheck size={17} />
                  {persistent
                    ? "Persistencia concedida"
                    : "Solicitar persistencia"}
                </button>
              </section>
              <div className="storage-note">
                <BookOpen size={18} />
                <span>
                  Aplicación local, sin autenticación ni sincronización. El OCR
                  se ejecuta con Tesseract.js y no sube tus imágenes.
                </span>
              </div>
            </div>
          )}
        </main>
        <footer className="app-footer">
          <span>
            RIFTBOUND <span className="muted">/ DECK MANAGER</span>
          </span>
          <span>Hecho para construir tu próxima jugada.</span>
        </footer>
      </div>
      <input
        hidden
        ref={backupInput}
        type="file"
        accept="application/json,.json"
        onChange={(e) => {
          void readBackup(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {deleteDeck && (
        <ConfirmDialog
          title="¿Eliminar este mazo?"
          confirm="Eliminar mazo"
          busy={dialogBusy}
          onClose={() => setDeleteDeck(null)}
          onConfirm={() => {
            setDialogBusy(true);
            void action(async () => {
              await deckRepository.remove(deleteDeck.id);
              setDeleteDeck(null);
            }, "Mazo eliminado.").finally(() => setDialogBusy(false));
          }}
        >
          <p>
            Se eliminará «{deleteDeck.name}» de este navegador. Esta acción no
            se puede deshacer.
          </p>
        </ConfirmDialog>
      )}
      {backup && (
        <ConfirmDialog
          title="Importar copia de seguridad"
          confirm={`Importar ${backup.decks.length} mazos`}
          busy={dialogBusy}
          onClose={() => setBackup(null)}
          onConfirm={() => {
            setDialogBusy(true);
            void action(async () => {
              await importBackup(backup);
              setBackup(null);
            }, "Colección importada. Tus mazos anteriores se han conservado.").finally(
              () => setDialogBusy(false),
            );
          }}
        >
          <p>
            El archivo contiene {backup.decks.length} mazos. Se añadirán a tu
            colección; los identificadores repetidos se importarán como copias.
          </p>
        </ConfirmDialog>
      )}
      {discardTarget && (
        <ConfirmDialog
          title="¿Salir sin guardar?"
          confirm="Descartar cambios"
          onClose={() => setDiscardTarget(null)}
          onConfirm={() => {
            setView(discardTarget);
            setDiscardTarget(null);
            setDraft(null);
          }}
        >
          <p>
            Los cambios de esta importación o revisión todavía no se han
            guardado.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
