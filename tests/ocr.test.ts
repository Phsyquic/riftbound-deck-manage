import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createWorker } from "tesseract.js";
import { recognizeImage } from "../src/services/ocr";
vi.mock("tesseract.js", () => ({ createWorker: vi.fn() }));
const file = new File(["test"], "deck.png", { type: "image/png" });
beforeEach(() => {
  vi.stubGlobal("location", { href: "http://localhost:5173/" });
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn().mockResolvedValue({ width: 100, height: 100, close: vi.fn() }),
  );
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("cancela durante la inicialización y libera el worker si llega tarde", async () => {
  let ready: (value: never) => void = () => {};
  vi.mocked(createWorker).mockImplementation(
    () =>
      new Promise((resolve) => {
        ready = resolve;
      }),
  );
  const controller = new AbortController();
  const pending = recognizeImage(file, vi.fn(), controller.signal);
  await vi.waitFor(() => expect(createWorker).toHaveBeenCalled());
  controller.abort();
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  const terminate = vi.fn().mockResolvedValue(undefined);
  ready({ terminate } as never);
  await vi.waitFor(() => expect(terminate).toHaveBeenCalledOnce());
});
it("cancela un reconocimiento que no resuelve su promesa al terminar el worker", async () => {
  const recognize = vi.fn(() => new Promise(() => {}));
  const terminate = vi.fn().mockResolvedValue(undefined);
  vi.mocked(createWorker).mockResolvedValue({ recognize, terminate } as never);
  const controller = new AbortController();
  const pending = recognizeImage(file, vi.fn(), controller.signal);
  await vi.waitFor(() => expect(recognize).toHaveBeenCalled());
  controller.abort();
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  expect(terminate).toHaveBeenCalled();
});
it("libera el worker al vencer el tiempo máximo", async () => {
  vi.useFakeTimers();
  const terminate = vi.fn().mockResolvedValue(undefined);
  vi.mocked(createWorker).mockResolvedValue({
    recognize: vi.fn(() => new Promise(() => {})),
    terminate,
  } as never);
  const pending = recognizeImage(file, vi.fn(), new AbortController().signal);
  const rejected = expect(pending).rejects.toThrow("demasiado");
  await vi.advanceTimersByTimeAsync(120_001);
  await rejected;
  expect(terminate).toHaveBeenCalled();
});
it("rechaza tipos no admitidos antes de crear el worker", async () => {
  await expect(
    recognizeImage(
      new File(["bad"], "bad.svg", { type: "image/svg+xml" }),
      vi.fn(),
      new AbortController().signal,
    ),
  ).rejects.toThrow("PNG");
  expect(createWorker).not.toHaveBeenCalled();
});
it("rechaza imágenes con demasiados píxeles y libera el bitmap", async () => {
  const close = vi.fn();
  vi.mocked(createImageBitmap).mockResolvedValue({
    width: 10_000,
    height: 10_000,
    close,
  } as never);
  await expect(
    recognizeImage(file, vi.fn(), new AbortController().signal),
  ).rejects.toThrow("megapíxeles");
  expect(close).toHaveBeenCalled();
  expect(createWorker).not.toHaveBeenCalled();
});
