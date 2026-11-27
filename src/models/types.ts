export const SECTIONS = [
  "legend",
  "champion",
  "main",
  "battlefields",
  "runes",
  "sideboard",
] as const;
export type Section = (typeof SECTIONS)[number];
export const SECTION_LABELS: Record<Section, string> = {
  legend: "Legend",
  champion: "Champion",
  main: "Main Deck",
  battlefields: "Battlefields",
  runes: "Rune Pool",
  sideboard: "Sideboard",
};
export interface Card {
  id: string;
  name: string;
  aliases: string[];
  type: string;
  supertype: string;
  domains: string[];
  text: string;
  imageUrl?: string;
  printingId?: string;
  /** Optional official legality metadata.  It is intentionally absent for old caches. */
  canonicalNameId?: string;
  championTags?: string[];
  isSignature?: boolean;
  setCode?: string;
  collectorNumber?: number;
  normalCollectorNumber?: boolean;
  releasedAtByRegion?: Record<string, string>;
  reprintEvidence?: {
    rulesVersion: string;
    canonicalNameId: string;
    setCode: string;
    releasedAtByRegion: Record<string, string>;
  };
  domainException?: { rulesVersion: string; allowedDomains: string[] };
}
export interface DeckEntry {
  id: string;
  section: Section;
  quantity: number;
  name: string;
  cardId?: string;
  original: string;
}
export interface Deck {
  id: string;
  name: string;
  legend: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  entries: DeckEntry[];
  sourceText: string;
}
export interface CatalogMeta {
  key: string;
  updatedAt: string;
  count: number;
  imageVersion?: number;
}
export interface CachedImage {
  url: string;
  blob: Blob;
}
export interface Backup {
  format: "riftbound-deck-manager";
  version: 1;
  exportedAt: string;
  decks: Deck[];
}
