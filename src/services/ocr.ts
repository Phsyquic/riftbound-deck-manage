import { createWorker, type Worker } from "tesseract.js";
export async function recognizeImage(
  file: File,
  progress: (value: number) => void,
  signal: AbortSignal,
): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw new Error("Selecciona una imagen PNG, JPG o WebP.");
  if (file.size > 20 * 1024 * 1024)
    throw new Error("La imagen supera el límite de 20 MB.");
  const bitmap = await createImageBitmap(file);
  const pixels = bitmap.width * bitmap.height;
  bitmap.close();
  if (pixels > 40_000_000)
    throw new Error(
      "La imagen es demasiado grande. Reduce su resolución a menos de 40 megapíxeles.",
    );
  const base = new URL(`${import.meta.env.BASE_URL}ocr/`, location.href).href;
  let worker: Worker | undefined;
  let rejectStop: (reason: Error) => void = () => {};
  let stopped = false;
  const stop = new Promise<never>((_, reject) => {
    rejectStop = reject;
  });
  const abort = () => {
    stopped = true;
    rejectStop(new DOMException("Cancelado", "AbortError"));
    void worker?.terminate();
  };
  signal.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(() => {
    stopped = true;
    rejectStop(
      new Error("El OCR ha tardado demasiado. Prueba una imagen más pequeña."),
    );
    void worker?.terminate();
  }, 120_000);
  try {
    if (signal.aborted) throw new DOMException("Cancelado", "AbortError");
    const initialization = createWorker("eng", 1, {
      workerPath: `${base}worker.min.js`,
      corePath: base,
      langPath: base.replace(/\/$/, ""),
      workerBlobURL: false,
      errorHandler: (error) =>
        rejectStop(
          new Error(`No se pudo iniciar el OCR local: ${String(error)}`),
        ),
      logger: (m) => {
        if (!stopped && m.status === "recognizing text") progress(m.progress);
      },
    }).then(async (ready) => {
      // Initialization can finish after cancellation; release that late worker too.
      if (stopped) {
        await ready.terminate();
        throw new DOMException("Cancelado", "AbortError");
      }
      return ready;
    });
    worker = await Promise.race([initialization, stop]);
    if (signal.aborted) throw new DOMException("Cancelado", "AbortError");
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
    await worker?.terminate();
  }
}
