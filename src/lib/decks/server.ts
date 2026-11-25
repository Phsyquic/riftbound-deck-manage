import "server-only";

import { createClient } from "../supabase/server";

export async function getAuthorizedDeckClient() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return supabase;
}

export const privateDeckHeaders = {
  "Cache-Control": "private, no-store",
  Pragma: "no-cache",
};

export function deckErrorResponse(status: number, message: string) {
  return Response.json(
    { message },
    { status, headers: privateDeckHeaders },
  );
}
