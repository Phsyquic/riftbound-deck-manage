import { deckToRemoteRpc } from "../../../../services/remote-deck-mapper";
import { parseDeck } from "../../../../services/deck-validation";
import { DECK_LIMITS } from "../../../../services/deck-limits";
import {
  deckErrorResponse,
  getAuthorizedDeckClient,
  privateDeckHeaders,
  readDeckJson,
  validateDeckMutationRequest,
} from "../../../../lib/decks/server";

export const dynamic = "force-dynamic";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function POST(request: Request) {
  const invalidRequest = validateDeckMutationRequest(request);
  if (invalidRequest) return invalidRequest;
  const supabase = await getAuthorizedDeckClient(request);
  if (!supabase) return deckErrorResponse(401, "La sesión ha caducado. Inicia sesión de nuevo.");

  let decks;
  try {
    const payload = await readDeckJson(request);
    if (!isRecord(payload) || !Array.isArray(payload.decks) || payload.decks.length > DECK_LIMITS.importDecks) {
      throw new Error("invalid body");
    }
    decks = payload.decks.map(parseDeck);
  } catch {
    return deckErrorResponse(422, "La colección no tiene una estructura válida.");
  }

  const { error } = await supabase.rpc("import_decks", {
    p_decks: decks.map((deck) => {
      const rpc = deckToRemoteRpc(deck);
      return {
        id: rpc.p_id,
        name: rpc.p_name,
        legend: rpc.p_legend,
        notes: rpc.p_notes,
        sourceText: rpc.p_source_text,
        createdAt: rpc.p_created_at,
        updatedAt: rpc.p_updated_at,
        entries: rpc.p_entries,
      };
    }),
  });
  if (error) {
    const denied = error.code === "42501";
    return deckErrorResponse(
      denied ? 403 : 422,
      denied
        ? "No tienes permiso para importar esta colección."
        : "La colección fue rechazada y no se guardó ningún mazo.",
    );
  }

  return Response.json({ count: decks.length }, { headers: privateDeckHeaders });
}
