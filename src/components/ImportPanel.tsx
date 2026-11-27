import { useEffect, useRef, useState } from "react";
import { FileText, ImagePlus, ScanText, Upload } from "lucide-react";
import { recognizeImage } from "../services/ocr";
import { shouldApplyOcrResult } from "../services/ocr-import";
export function ImportPanel({
  onReview,
  onCancel,
  storageMode,
}: {
  onReview: (text: string) => void;
  onCancel: () => void;
  storageMode: "local" | "remote";
}) {
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"text" | "image">("text");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [filename, setFilename] = useState("");
  const controller = useRef<AbortController | null>(null);
  const runId = useRef(0);
  const textRevision = useRef(0);
  const currentText = useRef("");
  const mounted = useRef(true);
  const input = useRef<HTMLInputElement>(null);
  useEffect(
    () => () => {
      mounted.current = false;
      controller.current?.abort();
    },
    [],
  );
  const isCurrent = (id: number, current: AbortController) =>
    mounted.current && runId.current === id && controller.current === current;
  const cancelOcr = () => {
    runId.current += 1;
    controller.current?.abort();
    controller.current = null;
    if (mounted.current) {
      setBusy(false);
      setProgress(0);
    }
  };
  async function read(file?: File) {
    if (!file) return;
    cancelOcr();
    const id = ++runId.current;
    const revisionAtStart = textRevision.current;
    setBusy(true);
    setError("");
    setProgress(0);
    setFilename(file.name);
    const current = new AbortController();
    controller.current = current;
    try {
      const result = await recognizeImage(
        file,
        (value) => {
          if (isCurrent(id, current)) setProgress(value);
        },
        current.signal,
      );
      if (
        isCurrent(id, current) &&
        shouldApplyOcrResult(
          currentText.current,
          revisionAtStart,
          textRevision.current,
        )
      ) {
        currentText.current = result;
        setText(result);
        setMode("text");
      }
    } catch (e) {
      if (isCurrent(id, current) && !current.signal.aborted)
        setError(
          e instanceof Error ? e.message : "No se pudo procesar la imagen.",
        );
    } finally {
      if (isCurrent(id, current)) {
        controller.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <div className="import-layout">
      <section className="panel import-panel">
        <div className="tabs">
          <button
            className={mode === "text" ? "active" : ""}
            onClick={() => setMode("text")}
          >
            <FileText size={18} /> Pegar texto
          </button>
          <button
            className={mode === "image" ? "active" : ""}
            onClick={() => setMode("image")}
          >
            <ImagePlus size={18} /> Subir imagen
          </button>
        </div>
        {mode === "text" ? (
          <>
            <label htmlFor="decklist">
              Decklist{" "}
              {filename && (
                <span className="muted">· extraída de {filename}</span>
              )}
            </label>
            <textarea
              id="decklist"
              className="decklist-input"
              value={text}
              onChange={(e) => {
                textRevision.current += 1;
                currentText.current = e.target.value;
                setText(e.target.value);
              }}
              placeholder={
                "Legend\n1 Jinx, Loose Cannon\n\nChampion\n1 Jinx, Demolitionist\n\nMain Deck\n3 Get Excited!\n\nBattlefields\n1 Zaun\n\nRune Pool\n6 Fury Rune\n6 Chaos Rune\n\nSideboard\n…"
              }
              spellCheck={false}
            />
            <p className="hint">
              Acepta «3 Carta», «3xCarta», «Carta x3» y listas con negritas
              Markdown, incluso con cantidad y nombre en líneas separadas. Rune
              Deck se importa como Rune Pool. Revisa siempre el resultado.
            </p>
          </>
        ) : (
          <div
            className="dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void read(e.dataTransfer.files[0]);
            }}
          >
            <div className="upload-symbol">
              <Upload size={30} />
            </div>
            <h3>Tu decklist empieza aquí</h3>
            <p>Arrastra una captura o selecciona una imagen.</p>
            <button disabled={busy} onClick={() => input.current?.click()}>
              Seleccionar imagen
            </button>
            <small>PNG, JPG o WebP · hasta 20 MB</small>
            <input
              ref={input}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(e) => {
                void read(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        )}
        {busy && (
          <div role="status" className="ocr-progress">
            <span>Reconociendo texto… {Math.round(progress * 100)} %</span>
            <progress value={progress} max={1} />
            <button onClick={cancelOcr}>
              Cancelar OCR
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
        <div className="panel-actions">
          <button
            onClick={() => {
              cancelOcr();
              onCancel();
            }}
          >
            Cancelar
          </button>
          <button
            className="primary"
            disabled={!text.trim() || busy}
            onClick={() => onReview(text)}
          >
            <ScanText size={18} /> Revisar importación
          </button>
        </div>
      </section>
      <aside className="import-guide">
        <span className="eyebrow">DE LA LISTA A TU BIBLIOTECA</span>
        <h2>Cada carta, en su sitio.</h2>
        <p>Importa tu mazo y comprueba el resultado antes de guardarlo.</p>
        <div className="guide-step">
          <span>1</span>
          <div>
            <strong>Añade tu lista</strong>
            <p>
              Pega texto o extrae el contenido de una captura con OCR local.
            </p>
          </div>
        </div>
        <div className="guide-step">
          <span>2</span>
          <div>
            <strong>Revisa las coincidencias</strong>
            <p>
              Corrige nombres, cantidades y secciones. Tú decides sobre cada
              carta dudosa.
            </p>
          </div>
        </div>
        <div className="guide-step">
          <span>3</span>
          <div>
            <strong>Guarda y organiza</strong>
            <p>
              {storageMode === "remote"
                ? "El mazo se guarda en la colección privada de tu cuenta y puedes exportarlo cuando quieras."
                : "Tu colección permanece en este navegador y puedes exportarla cuando quieras."}
            </p>
          </div>
        </div>
        <div className="privacy-note">
          Las imágenes se procesan en tu ordenador. No se envían a ningún
          servidor.
        </div>
      </aside>
    </div>
  );
}
