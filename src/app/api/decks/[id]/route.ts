import { deckFromRemoteRow } from "../../../../services/remote-deck-mapper";
import {
  deckErrorResponse,
  getAuthorizedDeckClient,
  privateDeckHeaders,
  validateDeckMutationRequest,
} from "../../../../lib/decks/server";
import { DECK_LIMITS, isUtf8Within } from "../../../../services/deck-limits";

export const dynamic = "force-dynamic";

const deckSelection = `
  id, name, legend, notes, source_text, created_at, updated_at,
  deck_entries (id, position, section, quantity, name, card_id, original)
`;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const supabase = await getAuthorizedDeckClient(request);
  if (!supabase) return deckErrorResponse(401, "La sesión ha caducado. Inicia sesión de nuevo.");
  const { id } = await params;
  if (!id || !isUtf8Within(id, DECK_LIMITS.idBytes)) {
    return deckErrorResponse(404, "Mazo no encontrado.");
  }
  const { data, error } = await supabase
    .from("decks")
    .select(deckSelection)
    .eq("id", id)
    .maybeSingle();
  if (error) return deckErrorResponse(503, "No se pudo consultar el mazo remoto.");
  if (!data) return deckErrorResponse(404, "Mazo no encontrado.");
  try {
    return Response.json({ deck: deckFromRemoteRow(data) }, { headers: privateDeckHeaders });
  } catch {
    return deckErrorResponse(503, "El mazo remoto contiene datos inválidos.");
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const invalidRequest = validateDeckMutationRequest(request);
  if (invalidRequest) return invalidRequest;
  const supabase = await getAuthorizedDeckClient(request);
  if (!supabase) return deckErrorResponse(401, "La sesión ha caducado. Inicia sesión de nuevo.");
  const { id } = await params;
  if (!id || !isUtf8Within(id, DECK_LIMITS.idBytes)) {
    return deckErrorResponse(404, "Mazo no encontrado.");
  }
  const { error } = await supabase.from("decks").delete().eq("id", id);
  if (error) {
    const denied = error.code === "42501";
    return deckErrorResponse(
      denied ? 403 : 503,
      denied
        ? "No tienes permiso para eliminar este mazo."
        : "No se pudo eliminar el mazo remoto.",
    );
  }
  return Response.json({ ok: true }, { headers: privateDeckHeaders });
}
