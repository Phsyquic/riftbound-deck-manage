import {
  allowCatalogRequest,
  cardProviderDisabledResponse,
  catalogErrorResponse,
  fetchCatalog,
  rateLimitResponse,
  requestClient,
} from "../../../server/rifthunt";
import { CARD_PROVIDER_ENABLED } from "../../../config/card-provider";

export const revalidate = 86400;

export async function GET(request: Request) {
  if (!CARD_PROVIDER_ENABLED) return cardProviderDisabledResponse();
  if (!allowCatalogRequest(requestClient(request))) return rateLimitResponse();
  try {
    return Response.json(await fetchCatalog(), {
      headers: {
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch (error) {
    return catalogErrorResponse(error);
  }
}
