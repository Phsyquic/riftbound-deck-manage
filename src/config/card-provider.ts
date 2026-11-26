export function isCardProviderEnabled(value: string | undefined): boolean {
  if (value === undefined || value.trim() === "") return true;
  return value.trim().toLowerCase() === "true";
}

// This public build-time flag intentionally contains no secret. Keeping the
// check shared prevents the browser and Route Handlers from disagreeing.
export const CARD_PROVIDER_ENABLED = isCardProviderEnabled(
  process.env.NEXT_PUBLIC_CARD_PROVIDER_ENABLED,
);
