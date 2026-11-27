import { db } from "./database";
import { CARD_PROVIDER_ENABLED } from "../config/card-provider";

export interface LoadedImage {
  blob: Blob;
  cached: boolean;
}
const pending = new Map<string, Promise<LoadedImage>>();
const queue: Array<() => void> = [];
let active = 0;
function pump() {
  while (active < 2 && queue.length) {
    active++;
    queue.shift()!();
  }
}
function schedule<T>(work: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    queue.push(() => {
      void work()
        .then(resolve, reject)
        .finally(() => {
          // Bound both concurrent requests and bursts against image providers.
          setTimeout(() => {
            active--;
            pump();
          }, 500);
        });
    });
    pump();
  });
}
async function load(url: string, printingId?: string): Promise<LoadedImage> {
  const stored = await db.images.get(url).catch(() => undefined);
  if (stored) return { blob: stored.blob, cached: true };
  if (!CARD_PROVIDER_ENABLED)
    throw new Error(
      "El proveedor de cartas está desactivado; no se descargarán imágenes nuevas.",
    );
  return schedule(async () => {
    if (new URL(url).protocol !== "https:")
      throw new Error("URL de imagen no admitida.");
    let source = url;
    if (printingId) {
      // Resolve only viewed cards, rather than crawling the catalogue. RiftHunt's
      // sized images support CORS; the original Riot/TCGplayer URLs may not.
      try {
        const details = await fetch(
          `/api/catalog/cards/${encodeURIComponent(printingId)}`,
          { signal: AbortSignal.timeout(15_000), credentials: "omit" },
        );
        if (details.ok) {
          const data = await details.json();
          if (
            typeof data.images?.normal === "string" &&
            new URL(data.images.normal).protocol === "https:"
          )
            source = data.images.normal;
        }
      } catch {
        /* The original image can still work if the API is unavailable. */
      }
    }
    const response = await fetch(source, {
      signal: AbortSignal.timeout(20_000),
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok)
      throw new Error(`No se pudo descargar la imagen (${response.status}).`);
    const blob = await response.blob();
    if (
      !/^image\/(png|jpeg|webp|avif|gif)$/i.test(blob.type) ||
      !blob.size ||
      blob.size > 10 * 1024 * 1024
    )
      throw new Error("Imagen no válida o demasiado grande.");
    try {
      await db.images.put({ url, blob });
      return { blob, cached: true };
    } catch {
      return { blob, cached: false };
    }
  });
}
export function loadCardImage(
  url: string,
  printingId?: string,
): Promise<LoadedImage> {
  const current = pending.get(url);
  if (current) return current;
  const request = load(url, printingId).finally(() => pending.delete(url));
  pending.set(url, request);
  return request;
}

export async function loadCachedCardImage(url: string): Promise<LoadedImage | undefined> {
  const stored = await db.images.get(url).catch(() => undefined);
  return stored ? { blob: stored.blob, cached: true } : undefined;
}
