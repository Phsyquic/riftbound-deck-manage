import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, CloudUpload, HardDrive, X } from "lucide-react";
import type { Deck } from "../models/types";
import type { DeckRepository } from "../services/deck-repository";
import {
  previewLocalTransfer,
  type LocalTransferItem,
} from "../services/local-transfer";
import { RemoteDeckError } from "../services/remote-decks";
import { ConfirmDialog } from "./ConfirmDialog";

interface TransferResult {
  imported: number;
  omitted: number;
}

export function LocalTransferPanel({
  userId,
  localDecks,
  remoteDecks,
  repository,
  onImported,
  onUnauthorized,
}: {
  userId: string;
  localDecks: readonly Deck[];
  remoteDecks: readonly Deck[];
  repository: DeckRepository;
  onImported: () => Promise<void>;
  onUnauthorized: () => Promise<void>;
}) {
  const items = useMemo(
    () => previewLocalTransfer(localDecks, remoteDecks),
    [localDecks, remoteDecks],
  );
  const eligibleIds = useMemo(
    () => items.filter((item) => item.status === "ready").map((item) => item.deck.id),
    [items],
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(eligibleIds),
  );
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TransferResult | null>(null);
  const operation = useRef(0);

  useEffect(() => {
    return () => {
      operation.current += 1;
    };
  }, [userId]);
  useEffect(() => {
    setSelectedIds((current) =>
      new Set(eligibleIds.filter((id) => current.has(id))),
    );
  }, [eligibleIds]);

  const selected = items.filter(
    (item) => item.status === "ready" && selectedIds.has(item.deck.id),
  );
  const omitted = items.length - selected.length;

  function toggle(item: LocalTransferItem) {
    if (item.status !== "ready" || busy) return;
    setResult(null);
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(item.deck.id)) next.delete(item.deck.id);
      else next.add(item.deck.id);
      return next;
    });
  }

  async function transfer() {
    if (selected.length === 0) {
      setConfirming(false);
      return;
    }
    const version = ++operation.current;
    setBusy(true);
    setError("");
    try {
      const count = await repository.importDecks(
        selected.map((item) => item.deck),
        { collision: "reject" },
      );
      if (operation.current !== version) return;
      await onImported();
      if (operation.current !== version) return;
      setResult({ imported: count, omitted });
      setConfirming(false);
    } catch (caught) {
      if (operation.current !== version) return;
      setConfirming(false);
      setError(
        caught instanceof Error
          ? caught.message
          : "No se pudo importar la colección. No se guardó ningún mazo.",
      );
      if (caught instanceof RemoteDeckError && caught.code === "unauthorized") {
        await onUnauthorized();
      }
    } finally {
      if (operation.current === version) setBusy(false);
    }
  }

  return (
    <section className="panel settings-panel storage-wide transfer-panel">
      <CloudUpload className="gold" size={26} />
      <div className="transfer-content">
        <h2>Transferir colección local a esta cuenta</h2>
        <p>
          Revisa y elige los mazos de este navegador que quieres copiar a tu
          colección remota. Los originales locales no se modifican ni se eliminan.
        </p>
        <div className="transfer-summary" aria-label="Resumen de colección local">
          <span><HardDrive size={16} /> {items.length} locales</span>
          <ArrowRight size={16} aria-hidden="true" />
          <span><Check size={16} /> {eligibleIds.length} disponibles</span>
          <span><X size={16} /> {items.length - eligibleIds.length} omitidos</span>
        </div>
        {items.length === 0 ? (
          <p className="hint" role="status">
            No hay mazos locales en este navegador para transferir.
          </p>
        ) : (
          <fieldset className="transfer-list" disabled={busy}>
            <legend className="sr-only">Mazos locales para transferir</legend>
            {items.map((item) => (
              <label key={item.deck.id} className={`transfer-item ${item.status}`}>
                <input
                  type="checkbox"
                  checked={item.status === "ready" && selectedIds.has(item.deck.id)}
                  disabled={item.status !== "ready"}
                  onChange={() => toggle(item)}
                />
                <span>
                  <strong>{item.deck.name}</strong>
                  <small>{item.deck.entries.length} entradas · {item.reason}</small>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {error && <div className="notice error transfer-notice" role="alert">{error}</div>}
        {result && (
          <div className="notice success transfer-notice" role="status">
            Importación completada: {result.imported} mazos importados y {result.omitted} omitidos.
            La colección local permanece intacta.
          </div>
        )}
        <p className="hint">
          Los duplicados y las colisiones se omiten. La escritura seleccionada se
          ejecuta como una única transacción y nunca sobrescribe mazos remotos.
        </p>
      </div>
      <button
        className="primary"
        disabled={busy || selected.length === 0}
        onClick={() => {
          setError("");
          setConfirming(true);
        }}
      >
        <CloudUpload size={17} /> Transferir {selected.length} mazos
      </button>
      {confirming && (
        <ConfirmDialog
          title="Confirmar transferencia local"
          confirm={`Importar ${selected.length} mazos`}
          busy={busy}
          onClose={() => !busy && setConfirming(false)}
          onConfirm={() => void transfer()}
        >
          <p>
            Se copiarán {selected.length} mazos a la cuenta autenticada. Esta
            acción no borrará ni modificará la colección local. Se omitirán {omitted} mazos.
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
}
