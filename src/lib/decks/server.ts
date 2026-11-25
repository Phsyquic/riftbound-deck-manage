import "server-only";

import { createClient } from "../supabase/server";
import { DECK_LIMITS } from "../../services/deck-limits";

export const expectedUserHeader = "x-riftbound-user";

export async function getAuthorizedDeckClient(request: Request) {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (
    error ||
    typeof userId !== "string" ||
    request.headers.get(expectedUserHeader) !== userId
  ) return null;
  return supabase;
}

export function validateDeckMutationRequest(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return deckErrorResponse(403, "La solicitud no procede de este sitio.");
  }
  if (
    request.method === "POST" &&
    request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !==
      "application/json"
  ) {
    return deckErrorResponse(415, "Se requiere contenido JSON.");
  }
  return null;
}

export async function readDeckJson(request: Request): Promise<unknown> {
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > DECK_LIMITS.requestBodyBytes) {
    throw new Error("request too large");
  }
  if (!request.body) throw new Error("missing body");

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > DECK_LIMITS.requestBodyBytes) throw new Error("request too large");
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)) as unknown;
}

export const privateDeckHeaders = {
  "Cache-Control": "private, no-store",
  Pragma: "no-cache",
  Expires: "0",
  Vary: "Cookie",
};

export function deckErrorResponse(status: number, message: string) {
  return Response.json(
    { message },
    { status, headers: privateDeckHeaders },
  );
}
