import {
  allowCatalogRequest,
  cardProviderDisabledResponse,
  catalogErrorResponse,
  fetchCardDetail,
  rateLimitResponse,
  requestClient,
  validPrintingId,
} from "../../../../../server/rifthunt";
import { CARD_PROVIDER_ENABLED } from "../../../../../config/card-provider";

export const revalidate = 86400;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ printingId: string }> },
) {
  if (!CARD_PROVIDER_ENABLED) return cardProviderDisabledResponse();
  if (!allowCatalogRequest(requestClient(request))) return rateLimitResponse();
  const { printingId } = await params;
  if (!validPrintingId(printingId))
    return Response.json(
      { error: "Identificador de impresión no válido." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  try {
    return Response.json(await fetchCardDetail(printingId), {
      headers: {
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch (error) {
    return catalogErrorResponse(error);
  }
}
