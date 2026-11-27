import { db } from "./database";
import { CARD_PROVIDER_ENABLED } from "../config/card-provider";

export interface LoadedImage { blob: Blob; cached: boolean; }
const pending = new Map<string, Promise<LoadedImage>>();
const queue: Array<() => void> = [];
const MAX_DOWNLOAD_ATTEMPTS = 3;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
let active = 0;
function pump() { while (active < 2 && queue.length) { active++; queue.shift()!(); } }
function schedule<T>(work: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => { queue.push(() => { void work().then(resolve, reject).finally(() => {
    // Bound both concurrent requests and bursts against image providers.
    setTimeout(() => { active--; pump(); }, 500);
  }); }); pump(); });
}
function validImageBlob(blob: unknown): blob is Blob {
  return blob instanceof Blob && /^image\/(png|jpeg|webp|avif|gif)$/i.test(blob.type) && blob.size > 0 && blob.size <= MAX_IMAGE_BYTES;
}
async function readCachedImage(url: string) {
  const stored = await db.images.get(url).catch(() => undefined);
  if (!stored) return undefined;
  if (validImageBlob(stored.blob)) return stored;
  // A bad record must not poison later lazy loads; storage can be unavailable
  // while the deck itself remains usable, so deletion is best effort.
  await db.images.delete(url).catch(() => undefined);
  return undefined;
}
function retryable(error: unknown) {
  return !(error instanceof Error && (/\((?:3\d\d|4(?!08|29)\d\d)\)/.test(error.message) || error.message === "Imagen no válida o demasiado grande."));
}
async function downloadImage(source: string): Promise<Blob> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_DOWNLOAD_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(source, { signal: AbortSignal.timeout(20_000), credentials: "omit", referrerPolicy: "no-referrer" });
      if (!response.ok) {
        const error = new Error(`No se pudo descargar la imagen (${response.status}).`);
        if (!retryable(error) || attempt === MAX_DOWNLOAD_ATTEMPTS) throw error;
        lastError = error;
      } else {
        const blob = await response.blob();
        if (!validImageBlob(blob)) throw new Error("Imagen no válida o demasiado grande.");
        return blob;
      }
    } catch (error) {
      if (!retryable(error) || attempt === MAX_DOWNLOAD_ATTEMPTS) throw error;
      lastError = error;
    }
    // Bounded retry prevents a burst against the provider after transient errors.
    await new Promise((resolve) => setTimeout(resolve, attempt * 250));
  }
  throw lastError instanceof Error ? lastError : new Error("No se pudo descargar la imagen.");
}
async function load(url: string, printingId?: string): Promise<LoadedImage> {
  const stored = await readCachedImage(url);
  if (stored) return { blob: stored.blob, cached: true };
  if (!CARD_PROVIDER_ENABLED) throw new Error("El proveedor de cartas está desactivado; no se descargarán imágenes nuevas.");
  return schedule(async () => {
    // A queued request or another tab may have populated the same entry.
    const queued = await readCachedImage(url);
    if (queued) return { blob: queued.blob, cached: true };
    if (new URL(url).protocol !== "https:") throw new Error("URL de imagen no admitida.");
    let source = url;
    if (printingId) {
      try {
        const details = await fetch(`/api/catalog/cards/${encodeURIComponent(printingId)}`, { signal: AbortSignal.timeout(15_000), credentials: "omit" });
        if (details.ok) {
          const data = await details.json();
          if (typeof data.images?.normal === "string" && new URL(data.images.normal).protocol === "https:") source = data.images.normal;
        }
      } catch { /* The original image can still work if the API is unavailable. */ }
    }
    const blob = await downloadImage(source);
    try { await db.images.put({ url, blob }); return { blob, cached: true }; }
    catch { return { blob, cached: false }; } // Quota/IDB errors do not block decks.
  });
}
export function loadCardImage(url: string, printingId?: string): Promise<LoadedImage> {
  const current = pending.get(url);
  if (current) return current;
  const request = load(url, printingId).finally(() => pending.delete(url));
  pending.set(url, request);
  return request;
}
export async function loadCachedCardImage(url: string): Promise<LoadedImage | undefined> {
  const stored = await readCachedImage(url);
  return stored ? { blob: stored.blob, cached: true } : undefined;
}
/** Removes a record that the browser could not decode, allowing a later retry. */
export async function invalidateCachedCardImage(url: string) { await db.images.delete(url).catch(() => undefined); }
