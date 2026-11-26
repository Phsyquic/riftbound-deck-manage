import { db } from "./database";
import type { Card } from "../models/types";
import { CARD_PROVIDER_ENABLED } from "../config/card-provider";
export const CATALOG_URL = "/api/catalog";
function imageUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return;
  }
}
export function normalizeName(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[’‘]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}
export function decodeCatalog(value: unknown): Card[] {
  if (
    !value ||
    typeof value !== "object" ||
    !("cards" in value) ||
    !Array.isArray(value.cards) ||
    !value.cards.length
  )
    throw new Error(
      "El catálogo tiene un formato inesperado. Se conserva la copia anterior.",
    );
  const grouped = new Map<string, Card>();
  for (const raw of value.cards) {
    if (
      !raw ||
      typeof raw.oracle_id !== "string" ||
      typeof raw.name !== "string" ||
      typeof raw.cleanName !== "string" ||
      typeof raw.type !== "string" ||
      !Array.isArray(raw.domains) ||
      !raw.domains.every((d: unknown) => typeof d === "string")
    )
      throw new Error(
        "El catálogo contiene cartas incompletas. Se conserva la copia anterior.",
      );
    const existing = grouped.get(raw.oracle_id);
    if (existing) {
      existing.aliases = [...new Set([...existing.aliases, raw.name])];
      if (!existing.imageUrl && imageUrl(raw.imgUrl)) {
        existing.imageUrl = imageUrl(raw.imgUrl);
        existing.printingId =
          typeof raw.printing_id === "string" ? raw.printing_id : undefined;
      }
      continue;
    }
    grouped.set(raw.oracle_id, {
      id: raw.oracle_id,
      name: raw.cleanName,
      aliases: [raw.name, raw.cleanName],
      type: raw.type,
      supertype: typeof raw.supertype === "string" ? raw.supertype : "",
      domains: raw.domains,
      text: typeof raw.text === "string" ? raw.text : "",
      imageUrl: imageUrl(raw.imgUrl),
      printingId:
        typeof raw.printing_id === "string" ? raw.printing_id : undefined,
    });
  }
  return [...grouped.values()].sort((a, b) => a.name.localeCompare(b.name));
}
export async function refreshCatalog(
  options: { includeImages?: boolean } = {},
): Promise<number> {
  if (!CARD_PROVIDER_ENABLED)
    throw new Error(
      "El proveedor de cartas está desactivado. Tu catálogo local no se modificará.",
    );
  const meta = await db.meta.get("catalog");
  const upgradingImages = options.includeImages && meta?.imageVersion !== 1;
  if (
    meta &&
    !upgradingImages &&
    Date.now() - Date.parse(meta.updatedAt) < 86_400_000
  )
    throw new Error(
      "El catálogo ya se descargó en las últimas 24 horas. Puedes seguir usando la copia local.",
    );
  let response: Response;
  try {
    response = await fetch(CATALOG_URL, {
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new Error(
      "No se pudo descargar el catálogo. Comprueba tu conexión e inténtalo de nuevo. La copia local sigue disponible.",
    );
  }
  if (!response.ok)
    throw new Error(
      `RiftHunt respondió con HTTP ${response.status}. Se conserva el catálogo local; inténtalo más tarde.`,
    );
  const cards = decodeCatalog(await response.json());
  await db.transaction("rw", db.cards, db.meta, async () => {
    await db.cards.clear();
    await db.cards.bulkPut(cards);
    await db.meta.put({
      key: "catalog",
      updatedAt: new Date().toISOString(),
      count: cards.length,
      imageVersion: 1,
    });
  });
  return cards.length;
}
export function exactCard(name: string, cards: Card[]): Card | undefined {
  const normalized = normalizeName(name);
  const matches = cards.filter(
    (c) =>
      c.aliases.some((a) => normalizeName(a) === normalized) ||
      normalizeName(c.name) === normalized,
  );
  return matches.length === 1 ? matches[0] : undefined;
}
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        next[j - 1] + 1,
        row[j] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    row = next;
  }
  return row[b.length];
}
export function suggestCards(name: string, cards: Card[]): Card[] {
  const query = normalizeName(name).slice(0, 160);
  if (!query) return [];
  return cards
    .map((card) => ({
      card,
      score: normalizeName(card.name).includes(query)
        ? 0
        : distance(query, normalizeName(card.name)) /
          Math.max(query.length, card.name.length),
    }))
    .filter((x) => x.score < 0.55)
    .sort((a, b) => a.score - b.score)
    .slice(0, 4)
    .map((x) => x.card);
}
