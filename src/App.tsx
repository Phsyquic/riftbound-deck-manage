import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { usePathname, useRouter } from "next/navigation";
import {
  Archive,
  BookOpen,
  Check,
  Cloud,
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
import { emptyDeck, localDeckRepository } from "./services/decks";
import {
  filterAndSortDecks,
  type DeckRepository,
} from "./services/deck-repository";
import {
  createRemoteDeckRepository,
  RemoteDeckError,
} from "./services/remote-decks";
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
import { CARD_PROVIDER_ENABLED } from "./config/card-provider";
import { DeckCard } from "./components/DeckCard";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { LocalTransferPanel } from "./components/LocalTransferPanel";
import {
  AuthStatus,
  type AuthStatusValue,
} from "./components/AuthStatus";

type Route =
  | { view: "library" }
  | { view: "import" }
  | { view: "create" }
  | { view: "storage" }
  | { view: "viewer"; deckId: string }
  | { view: "editor"; deckId: string };

const NEW_DECK_STORAGE_KEY = "riftbound-new-deck-draft";

function isAuthStatus(value: unknown): value is AuthStatusValue {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const status = value as Record<string, unknown>;
  const hasValidShape =
    typeof status.configured === "boolean" &&
    typeof status.authenticated === "boolean" &&
    (status.userId === null || typeof status.userId === "string") &&
    (status.email === null || typeof status.email === "string");
  if (!hasValidShape) return false;
  return status.authenticated
    ? status.configured === true &&
        typeof status.userId === "string" &&
        status.userId.length > 0
    : status.userId === null;
}

function routeFromPath(pathname: string): Route {
  if (pathname === "/" || pathname === "/biblioteca") {
    return { view: "library" };
  }
  if (pathname === "/importar") return { view: "import" };
  if (pathname === "/mazos/nuevo") return { view: "create" };
  if (pathname === "/datos") return { view: "storage" };
  const editMatch = pathname.match(/^\/mazos\/([^/]+)\/editar$/);
  if (editMatch) {
    return { view: "editor", deckId: safeDecode(editMatch[1]) };
  }
  const viewMatch = pathname.match(/^\/mazos\/([^/]+)$/);
  if (viewMatch) {
    return { view: "viewer", deckId: safeDecode(viewMatch[1]) };
  }
  return { view: "library" };
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function deckPath(deckId: string, edit = false) {
  return `/mazos/${encodeURIComponent(deckId)}${edit ? "/editar" : ""}`;
}

export default function App() {
  const pathname = usePathname();
  const router = useRouter();
  const route = routeFromPath(pathname);
  const view = route.view;
  const [newDraft, setNewDraft] = useState<Deck | null>(null);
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
  const [discardTarget, setDiscardTarget] = useState<string | null>(null);
  const [persistent, setPersistent] = useState<boolean | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [dbError, setDbError] = useState("");
  const [collectionError, setCollectionError] = useState("");
  const [authStatus, setAuthStatus] = useState<AuthStatusValue | null>(null);
  const [authStatusError, setAuthStatusError] = useState("");
  const [remoteCollection, setRemoteCollection] = useState<
    { userId: string; decks: Deck[] } | undefined
  >();
  const remoteLoadVersion = useRef(0);
  const authStatusVersion = useRef(0);
  const cards = useLiveQuery(() => db.cards.toArray(), []);
  const localDecks = useLiveQuery(() =>
    db.decks.orderBy("updatedAt").reverse().toArray(),
  );
  const meta = useLiveQuery(() => db.meta.get("catalog"));
  const remoteUserId = authStatus?.authenticated ? authStatus.userId : null;
  const remoteScope = useMemo(() => {
    if (!remoteUserId) return null;
    const controller = new AbortController();
    return {
      controller,
      repository: createRemoteDeckRepository(remoteUserId, controller.signal),
    };
  }, [remoteUserId]);
  const remoteRepository = remoteScope?.repository;
  const repository: DeckRepository | undefined =
    authStatus === null
      ? undefined
      : remoteUserId
        ? remoteRepository
        : localDeckRepository;
  const decks =
    authStatus === null
      ? undefined
      : remoteUserId
        ? remoteCollection?.userId === remoteUserId
          ? remoteCollection.decks
          : undefined
        : localDecks;
  const remoteMode = repository?.mode === "remote";
  const draftStorageKey = remoteUserId
    ? `${NEW_DECK_STORAGE_KEY}:${remoteUserId}`
    : NEW_DECK_STORAGE_KEY;
  const selectedDeck =
    route.view === "viewer" || route.view === "editor"
      ? decks?.find((deck) => deck.id === route.deckId)
      : undefined;
  const backupInput = useRef<HTMLInputElement>(null);
  const currentPath = useRef(pathname);
  const hasUnsavedChanges =
    view === "import" || view === "create" || view === "editor";
  useEffect(() => {
    return () => remoteScope?.controller.abort();
  }, [remoteScope]);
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
  const refreshAuthStatus = useCallback(async () => {
    const version = ++authStatusVersion.current;
    setAuthStatusError("");
    try {
      const response = await fetch("/api/auth/status", { cache: "no-store" });
      const payload: unknown = await response.json();
      if (!response.ok || !isAuthStatus(payload)) throw new Error("invalid auth status");
      if (authStatusVersion.current !== version) return;
      setAuthStatus((current) =>
        current?.configured === payload.configured &&
        current.authenticated === payload.authenticated &&
        current.userId === payload.userId &&
        current.email === payload.email
          ? current
          : payload,
      );
    } catch {
      if (authStatusVersion.current !== version) return;
      setAuthStatus(null);
      setAuthStatusError(
        "No se pudo verificar la sesión. La colección permanece bloqueada para proteger tus datos.",
      );
    }
  }, []);
  const reloadRemote = useCallback(
    async (userId: string) => {
      const version = ++remoteLoadVersion.current;
      setRemoteCollection((current) =>
        current?.userId === userId ? current : undefined,
      );
      setCollectionError("");
      try {
        if (!remoteRepository) return;
        const nextDecks = await remoteRepository.list({ sort: "recent" });
        if (remoteLoadVersion.current === version) {
          setRemoteCollection({ userId, decks: nextDecks });
        }
      } catch (error) {
        if (remoteLoadVersion.current !== version) return;
        setRemoteCollection({ userId, decks: [] });
        setCollectionError(
          error instanceof Error
            ? error.message
            : "No se pudo cargar la colección remota.",
        );
        if (
          error instanceof RemoteDeckError &&
          error.code === "unauthorized"
        ) {
          await refreshAuthStatus();
        }
      }
    },
    [refreshAuthStatus, remoteRepository],
  );
  useEffect(() => {
    void refreshAuthStatus();
    const refresh = () => void refreshAuthStatus();
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [refreshAuthStatus]);
  useEffect(() => {
    setNewDraft(null);
    setDeleteDeck(null);
    setBackup(null);
    setCollectionError("");
    if (remoteUserId) void reloadRemote(remoteUserId);
    else {
      remoteLoadVersion.current += 1;
      setRemoteCollection(undefined);
    }
  }, [reloadRemote, remoteUserId]);
  useEffect(() => {
    currentPath.current = pathname;
  }, [pathname]);
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    const blockHistoryNavigation = () => {
      if (
        window.confirm(
          "Los cambios todavía no se han guardado. ¿Quieres salir y descartarlos?",
        )
      ) {
        if (view === "create" && authStatus !== null) {
          sessionStorage.removeItem(draftStorageKey);
        }
        return;
      }
      window.history.pushState(null, "", currentPath.current);
    };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("popstate", blockHistoryNavigation);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("popstate", blockHistoryNavigation);
    };
  }, [authStatus, draftStorageKey, hasUnsavedChanges, view]);
  useEffect(() => {
    if (view !== "create") return;
    if (authStatus === null) return;
    const stored = sessionStorage.getItem(draftStorageKey);
    if (stored) {
      try {
        setNewDraft(JSON.parse(stored) as Deck);
        return;
      } catch {
        sessionStorage.removeItem(draftStorageKey);
      }
    }
    const deck = emptyDeck();
    sessionStorage.setItem(draftStorageKey, JSON.stringify(deck));
    setNewDraft(deck);
  }, [authStatus, draftStorageKey, view]);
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
      if (e instanceof RemoteDeckError && e.code === "unauthorized") {
        setRemoteCollection(undefined);
        await refreshAuthStatus();
      }
    }
  }
  async function updateCatalog(includeImages = false) {
    setCatalogBusy(true);
    await action(async () => {
      await refreshCatalog({ includeImages });
    }, "Catálogo descargado y guardado para usar sin conexión.");
    setCatalogBusy(false);
  }
  function navigate(target: string) {
    if (pathname === target) return;
    if (hasUnsavedChanges) setDiscardTarget(target);
    else router.push(target);
  }
  function createManually() {
    const deck = emptyDeck();
    sessionStorage.setItem(draftStorageKey, JSON.stringify(deck));
    setNewDraft(deck);
    router.push("/mazos/nuevo");
  }
  function requireRepository(): DeckRepository {
    if (!repository) {
      throw new Error(
        "No se puede acceder a la colección hasta verificar la sesión.",
      );
    }
    return repository;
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
  const filtered = filterAndSortDecks(decks ?? [], {
    query,
    sort: sort === "name" ? "name" : "recent",
  });
  const titles = {
    library: "Mi biblioteca",
    import: "Importar decklist",
    create: "Revisar mazo",
    editor: selectedDeck?.name ?? "Editar mazo",
    storage: "Datos y copias",
    viewer: selectedDeck?.name ?? "Ver mazo",
  };
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          className="brand"
          href="/biblioteca"
          aria-disabled={authStatus === null}
          onClick={(e) => {
            e.preventDefault();
            if (authStatus !== null) navigate("/biblioteca");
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
              view === "library" ||
              view === "create" ||
              view === "editor" ||
              view === "viewer"
                ? "selected"
                : ""
            }
            disabled={authStatus === null}
            onClick={() => navigate("/biblioteca")}
          >
            <Layers3 size={19} /> Mi biblioteca{" "}
            <span className="nav-count">{decks?.length ?? 0}</span>
          </button>
          <button
            className={view === "import" ? "selected" : ""}
            disabled={authStatus === null}
            onClick={() => navigate("/importar")}
          >
            <FilePlus2 size={19} /> Importar decklist
          </button>
          <button
            className={view === "storage" ? "selected" : ""}
            disabled={authStatus === null}
            onClick={() => navigate("/datos")}
          >
            <Archive size={19} /> Datos y copias
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="local-badge">
            {authStatus === null ? (
              <ShieldCheck size={18} />
            ) : remoteMode ? (
              <Cloud size={18} />
            ) : (
              <HardDrive size={18} />
            )}
            <div>
              {authStatus === null
                ? "Colección bloqueada"
                : remoteMode
                  ? "Colección remota privada"
                  : "Tu colección es tuya"}
              <small>
                {authStatus === null
                  ? "Verificando la identidad"
                  : remoteMode
                  ? `Cuenta: ${authStatus?.email ?? "sesión activa"}`
                  : "Guardada en este navegador"}
              </small>
            </div>
          </div>
          <div className="sidebar-foot">
            <span className={`status-dot ${online ? "" : "offline"}`} />
            {online
              ? authStatus === null
                ? "Modo pendiente"
                : remoteMode
                  ? "Modo remoto"
                  : "Modo local"
              : "Sin conexión"}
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
          <div className="topbar-actions">
            <span className="private-label">
              <ShieldCheck size={16} /> {authStatus === null
                ? "Verificando privacidad"
                : remoteMode
                  ? "Remoto y privado"
                  : "Local y privado"}
            </span>
            <AuthStatus value={authStatus} />
          </div>
        </header>
        <main>
          {dbError && (
            <div className="notice error" role="alert">
              {dbError}
            </div>
          )}
          {collectionError && (
            <div className="notice error" role="alert">
              <span>{collectionError}</span>
              {remoteUserId && (
                <button onClick={() => void reloadRemote(remoteUserId)}>
                  Reintentar
                </button>
              )}
            </div>
          )}
          {authStatusError && (
            <div className="notice error" role="alert">
              <span>{authStatusError}</span>
              <button onClick={() => void refreshAuthStatus()}>
                Reintentar verificación
              </button>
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
                    : view === "editor" || view === "create"
                      ? "Comprueba cada carta. El mazo se guarda cuando tú lo decides."
                      : view === "viewer"
                        ? "Explora tus cartas o consulta la decklist completa."
                        : "Controla tu catálogo local y protege tu colección."}
              </p>
            </div>
            {view === "library" && authStatus !== null && (
              <button
                className="primary"
                onClick={() => navigate("/importar")}
              >
                <Plus size={18} /> Importar mazo
              </button>
            )}
          </div>
          {(view === "library" || view === "import") && !meta && (
            <div className="catalog-banner">
              <Database size={24} />
              <div>
                <strong>
                  {CARD_PROVIDER_ENABLED
                    ? "Primero, conecta tus cartas."
                    : "Proveedor de cartas desactivado."}
                </strong>
                <p>
                  {CARD_PROVIDER_ENABLED
                    ? "Descarga el catálogo de RiftHunt una vez para reconocer nombres sin conexión."
                    : "No se descargarán cartas ni imágenes nuevas. Las colecciones y copias locales existentes se conservan."}
                </p>
              </div>
              {CARD_PROVIDER_ENABLED && (
                <button
                  disabled={catalogBusy}
                  onClick={() => void updateCatalog()}
                >
                  <Download size={16} />
                  {catalogBusy ? "Descargando…" : "Descargar catálogo"}
                </button>
              )}
            </div>
          )}
          {view === "library" && decks === undefined && !dbError && (
            <div className="panel" role="status">
              {authStatus === null
                ? "Comprobando el modo de la colección…"
                : remoteMode
                  ? "Cargando colección remota privada…"
                  : "Cargando biblioteca desde IndexedDB…"}
            </div>
          )}
          {view === "library" && decks !== undefined && !dbError && (
            <>
              <div className="library-toolbar">
                <div className="library-tab">
                  <Layers3 size={18} /> Todos los mazos{" "}
                  <span className="count">{decks?.length ?? 0}</span>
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
                      onEdit={() => router.push(deckPath(deck.id, true))}
                      onView={() => router.push(deckPath(deck.id))}
                      onDuplicate={() =>
                        void action(
                          async () => {
                            await requireRepository().duplicate(deck);
                            if (remoteUserId) await reloadRemote(remoteUserId);
                          },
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
                      onClick={() => navigate("/importar")}
                    >
                      <Plus size={18} /> Importar mi primer mazo
                    </button>
                    <button onClick={createManually}>
                      <FolderOpen size={17} /> Crear manualmente
                    </button>
                  </div>
                  <div className="empty-features">
                    <span>
                      <Check size={15} /> OCR en tu ordenador
                    </span>
                    <span>
                      <Check size={15} /> {remoteMode ? "Colección privada" : "Sin cuentas"}
                    </span>
                    <span>
                      <Check size={15} /> {remoteMode ? "Disponible en tus dispositivos" : "Disponible sin conexión"}
                    </span>
                  </div>
                </div>
              )}
              <div className="library-footer">
                <span>
                  {remoteMode ? <Cloud size={15} /> : <HardDrive size={15} />} {remoteMode
                    ? "Colección privada · Supabase"
                    : "Almacenamiento local · IndexedDB"}
                </span>
                <button
                  className="text-button"
                  onClick={() => navigate("/datos")}
                >
                  Gestionar copias de seguridad
                </button>
              </div>
            </>
          )}
          {view === "import" && repository && (
            <ImportPanel
              storageMode={remoteMode ? "remote" : "local"}
              onCancel={() => navigate("/biblioteca")}
              onReview={(text) => {
                const entries = parseDecklist(text, cards ?? []);
                if (!entries.length) {
                  setNotice({
                    text: "No hay cartas en el texto. Añade al menos una carta.",
                    error: true,
                  });
                  return;
                }
                const deck = { ...emptyDeck(), entries, sourceText: text };
                sessionStorage.setItem(
                  draftStorageKey,
                  JSON.stringify(deck),
                );
                setNewDraft(deck);
                router.push("/mazos/nuevo");
              }}
            />
          )}
          {(view === "viewer" || view === "editor") &&
            decks === undefined &&
            !dbError && (
              <div className="panel" role="status">
                {remoteMode
                  ? "Cargando mazo desde tu colección remota…"
                  : "Cargando mazo desde este navegador…"}
              </div>
            )}
          {(view === "viewer" || view === "editor") &&
            decks !== undefined &&
            !selectedDeck &&
            !dbError && (
              <div className="empty-library" role="status">
                <span className="eyebrow">MAZO NO ENCONTRADO</span>
                <h2>
                  Este mazo no existe en {remoteMode ? "tu colección remota" : "este navegador"}
                </h2>
                <p>
                  Comprueba el identificador de la URL o vuelve a tu biblioteca.
                </p>
                <button
                  className="primary"
                  onClick={() => router.push("/biblioteca")}
                >
                  Volver a biblioteca
                </button>
              </div>
            )}
          {(view === "viewer" || view === "editor" || view === "create") &&
            cards === undefined &&
            !dbError && (
              <div className="panel" role="status">
                Cargando catálogo desde IndexedDB…
              </div>
            )}
          {view === "viewer" && selectedDeck && cards !== undefined && (
            <DeckViewer
              key={selectedDeck.id}
              deck={selectedDeck}
              cards={cards}
              onEdit={() => router.push(deckPath(selectedDeck.id, true))}
              onBack={() => router.push("/biblioteca")}
              onRefreshCatalog={() => void updateCatalog(true)}
              catalogBusy={catalogBusy}
              needsImageCatalog={meta?.imageVersion !== 1}
              cardProviderEnabled={CARD_PROVIDER_ENABLED}
            />
          )}
          {view === "editor" && selectedDeck && cards !== undefined && (
            <DeckEditor
              key={selectedDeck.id}
              initial={selectedDeck}
              cards={cards}
              onCancel={() => navigate("/biblioteca")}
              onSave={async (deck) => {
                await requireRepository().save(deck);
                if (remoteUserId) await reloadRemote(remoteUserId);
                setNotice({ text: "Mazo guardado en tu biblioteca." });
                router.push("/biblioteca");
              }}
            />
          )}
          {view === "create" && newDraft && cards !== undefined && (
            <DeckEditor
              key={newDraft.id}
              initial={newDraft}
              cards={cards}
              onCancel={() => navigate("/biblioteca")}
              onSave={async (deck) => {
                await requireRepository().save(deck);
                if (remoteUserId) await reloadRemote(remoteUserId);
                sessionStorage.removeItem(draftStorageKey);
                setNewDraft(null);
                setNotice({ text: "Mazo guardado en tu biblioteca." });
                router.push("/biblioteca");
              }}
            />
          )}
          {view === "storage" && repository && (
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
                  disabled={catalogBusy || !CARD_PROVIDER_ENABLED}
                  onClick={() => void updateCatalog()}
                >
                  <RefreshCw size={17} />
                  {catalogBusy
                    ? "Descargando…"
                    : !CARD_PROVIDER_ENABLED
                      ? "Proveedor desactivado"
                    : meta
                      ? "Actualizar catálogo"
                      : "Descargar catálogo"}
                </button>
                <p className="hint">
                  {CARD_PROVIDER_ENABLED
                    ? "Máximo una descarga cada 24 horas. Las ilustraciones se guardan por separado al abrir la vista visual de un mazo."
                    : "No se realizan solicitudes nuevas. El catálogo y las imágenes ya guardados permanecen en este navegador."}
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
                  {decks?.length ?? 0}
                  <span>mazos en tu colección</span>
                </div>
                <div className="stack-actions">
                  <button
                    className="primary"
                    onClick={() =>
                      void action(
                        () => exportBackup(requireRepository()),
                        "Copia JSON exportada.",
                      )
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
                  descarga por separado. Solo se usa la colección {remoteMode ? "remota activa" : "local"}.
                </p>
              </section>
              <section className="panel settings-panel storage-wide">
                <HardDrive className="gold" size={25} />
                <div>
                  <h2>{remoteMode ? "Caché en este ordenador" : "Almacenamiento en este ordenador"}</h2>
                  <p>
                    {remoteMode
                      ? "El catálogo y las imágenes permanecen en IndexedDB para ahorrar descargas. Los mazos se recuperan desde tu cuenta."
                      : <>Los datos persisten al cerrar la aplicación. Usa siempre{" "}<strong>http://localhost:5173</strong> y el mismo perfil del navegador.</>}
                  </p>
                  <p className="hint">
                    {remoteMode
                      ? "Borrar los datos del navegador elimina únicamente las cachés y la colección local separada; no elimina los mazos remotos. "
                      : "Borrar los datos del navegador también borra los mazos. Las copias JSON permiten recuperarlos. "}
                    {persistent
                      ? "El navegador ha concedido almacenamiento persistente a IndexedDB."
                      : "Puedes solicitar protección frente a la limpieza automática de IndexedDB."}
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
              {remoteMode &&
                remoteUserId &&
                remoteRepository &&
                localDecks !== undefined &&
                decks !== undefined && (
                  <LocalTransferPanel
                    key={remoteUserId}
                    userId={remoteUserId}
                    localDecks={localDecks}
                    remoteDecks={decks}
                    repository={remoteRepository}
                    onImported={() => reloadRemote(remoteUserId)}
                    onUnauthorized={refreshAuthStatus}
                  />
                )}
              <div className="storage-note">
                {remoteMode ? <Cloud size={18} /> : <BookOpen size={18} />}
                <span>
                  {remoteMode
                    ? "La sesión usa una colección remota privada. Los mazos locales permanecen separados y no se suben automáticamente."
                    : "Modo local sin sincronización. Los mazos permanecen en este navegador."}{" "}
                  El OCR se ejecuta con Tesseract.js y no sube tus imágenes.
                </span>
              </div>
            </div>
          )}
        </main>
        <footer className="app-footer">
          <span>
            RIFTBOUND <span className="muted">/ DECK MANAGER</span>
          </span>
          <span>
            Riftbound Deck Manager was created under Riot Games&apos; "Legal
            Jibber Jabber" policy using assets owned by Riot Games. Riot Games
            does not endorse or sponsor this project.
          </span>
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
              await requireRepository().remove(deleteDeck.id);
              if (remoteUserId) await reloadRemote(remoteUserId);
              setDeleteDeck(null);
            }, "Mazo eliminado.").finally(() => setDialogBusy(false));
          }}
        >
          <p>
            Se eliminará «{deleteDeck.name}» de tu colección {remoteMode ? "remota" : "local"}. Esta acción no se puede deshacer.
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
              await importBackup(backup, requireRepository());
              if (remoteUserId) await reloadRemote(remoteUserId);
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
            if (view === "create") {
              sessionStorage.removeItem(draftStorageKey);
              setNewDraft(null);
            }
            router.push(discardTarget);
            setDiscardTarget(null);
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
