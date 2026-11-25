import { deckFromRemoteRow, deckToRemoteRpc } from "../../../services/remote-deck-mapper";
import { filterAndSortDecks, type DeckSort } from "../../../services/deck-repository";
import { parseDeck } from "../../../services/deck-validation";
import {
  deckErrorResponse,
  getAuthorizedDeckClient,
  privateDeckHeaders,
  readDeckJson,
  validateDeckMutationRequest,
} from "../../../lib/decks/server";

export const dynamic = "force-dynamic";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const deckSelection = `
  id, name, legend, notes, source_text, created_at, updated_at,
  deck_entries (id, position, section, quantity, name, card_id, original)
`;

export async function GET(request: Request) {
  const supabase = await getAuthorizedDeckClient(request);
  if (!supabase) return deckErrorResponse(401, "La sesión ha caducado. Inicia sesión de nuevo.");

  const { data, error } = await supabase.from("decks").select(deckSelection);
  if (error) return deckErrorResponse(503, "No se pudo cargar la colección remota.");

  try {
    const url = new URL(request.url);
    const sort: DeckSort = url.searchParams.get("sort") === "name" ? "name" : "recent";
    const decks = filterAndSortDecks((data ?? []).map(deckFromRemoteRow), {
      query: url.searchParams.get("query") ?? "",
      sort,
    });
    return Response.json({ decks }, { headers: privateDeckHeaders });
  } catch {
    return deckErrorResponse(503, "La colección remota contiene datos inválidos.");
  }
}

export async function POST(request: Request) {
  const invalidRequest = validateDeckMutationRequest(request);
  if (invalidRequest) return invalidRequest;
  const supabase = await getAuthorizedDeckClient(request);
  if (!supabase) return deckErrorResponse(401, "La sesión ha caducado. Inicia sesión de nuevo.");

  let deck;
  try {
    const payload = await readDeckJson(request);
    if (!isRecord(payload)) throw new Error("invalid body");
    deck = parseDeck(payload.deck);
  } catch {
    return deckErrorResponse(422, "El mazo no tiene una estructura válida.");
  }

  const { error } = await supabase.rpc("save_deck", deckToRemoteRpc(deck));
  if (error) {
    const denied = error.code === "42501";
    return deckErrorResponse(
      denied ? 403 : 422,
      denied
        ? "No tienes permiso para guardar este mazo."
        : "El mazo fue rechazado y no se guardó ningún cambio.",
    );
  }
  return Response.json({ deck }, { headers: privateDeckHeaders });
}
