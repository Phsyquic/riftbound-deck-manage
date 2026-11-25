import {
  allowCatalogRequest,
  catalogErrorResponse,
  fetchCatalog,
  rateLimitResponse,
  requestClient,
} from "../../../server/rifthunt";

export const revalidate = 86400;

export async function GET(request: Request) {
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
