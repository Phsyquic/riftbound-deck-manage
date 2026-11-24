import { useEffect, useRef, type ReactNode } from "react";
export function ConfirmDialog({
  title,
  children,
  confirm,
  onConfirm,
  onClose,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  confirm: string;
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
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
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <h2>{title}</h2>
      {children}
      <div className="panel-actions">
        <button disabled={busy} onClick={onClose}>
          Cancelar
        </button>
        <button className="primary" disabled={busy} onClick={onConfirm}>
          {busy ? "Procesando…" : confirm}
        </button>
      </div>
    </dialog>
  );
}
