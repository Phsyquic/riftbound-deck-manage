import { createWorker, type Worker } from "tesseract.js";

export const OCR_TIMEOUT_MS = 120_000;

function abortError() {
  return new DOMException("Cancelado", "AbortError");
}
export async function recognizeImage(
  file: File,
  progress: (value: number) => void,
  signal: AbortSignal,
): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw new Error("Selecciona una imagen PNG, JPG o WebP.");
  if (file.size > 20 * 1024 * 1024)
    throw new Error("La imagen supera el límite de 20 MB.");
  let worker: Worker | undefined;
  let released = false;
  const release = async (lateWorker?: Worker) => {
    const target = lateWorker ?? worker;
    if (!target || released) return;
    released = true;
    await target.terminate();
  };
  let rejectStop: (reason: Error) => void = () => {};
  let stopped = false;
  const stop = new Promise<never>((_, reject) => {
    rejectStop = reject;
  });
  const stopWith = (reason: Error) => {
    if (stopped) return;
    stopped = true;
    rejectStop(reason);
    void release();
  };
  const abort = () => stopWith(abortError());
  signal.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(() => {
    stopWith(
      new Error("El OCR ha tardado demasiado. Prueba una imagen más pequeña."),
    );
  }, OCR_TIMEOUT_MS);
  let bitmap: ImageBitmap | undefined;
  try {
    if (signal.aborted) throw abortError();
    const bitmapPromise = createImageBitmap(file).then((candidate) => {
      if (stopped) {
        candidate.close();
        return undefined;
      }
      return candidate;
    });
    bitmap = await Promise.race([bitmapPromise, stop]);
    if (!bitmap) throw abortError();
    const pixels = bitmap.width * bitmap.height;
    bitmap.close();
    bitmap = undefined;
    if (pixels > 40_000_000)
      throw new Error(
        "La imagen es demasiado grande. Reduce su resolución a menos de 40 megapíxeles.",
      );
    if (signal.aborted) throw abortError();
    const base = new URL("/ocr/", location.href).href;
    const initialization = createWorker("eng", 1, {
      workerPath: `${base}worker.min.js`,
      corePath: base,
      langPath: base.replace(/\/$/, ""),
      workerBlobURL: false,
      errorHandler: (error) =>
        stopWith(new Error(`No se pudo iniciar el OCR local: ${String(error)}`)),
      logger: (m) => {
        if (!stopped && m.status === "recognizing text") progress(m.progress);
      },
    }).then(async (ready) => {
      // Initialization can finish after cancellation; release that late worker too.
      if (stopped) {
        await release(ready);
        throw abortError();
      }
      return ready;
    });
    worker = await Promise.race([initialization, stop]);
    if (signal.aborted) throw abortError();
    const result = await Promise.race([worker.recognize(file), stop]);
    if (!result.data.text.trim())
      throw new Error(
        "No se detectó texto. Prueba una captura más nítida o pega la lista manualmente.",
      );
    return result.data.text;
  } finally {
    stopped = true;
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
    bitmap?.close();
    await release();
  }
}
