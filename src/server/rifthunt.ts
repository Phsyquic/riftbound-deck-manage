const RIFTHUNT_API = "https://api.rifthunt.com";
const PROJECT_USER_AGENT =
  "RiftboundDeckManager/0.1 (local pre-publication assessment)";
const BULK_MAX_BYTES = 8 * 1024 * 1024;
const DETAIL_MAX_BYTES = 512 * 1024;
const REQUESTS_PER_MINUTE = 60;

export function cardProviderDisabledResponse(): Response {
  return Response.json(
    { error: "El proveedor de cartas está desactivado." },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

interface RateWindow {
  minuteCount: number;
  minuteStartedAt: number;
  secondCount: number;
  secondStartedAt: number;
}

const rateWindows = new Map<string, RateWindow>();

export function requestClient(request: Request): string {
  return (
    request.headers.get("x-vercel-forwarded-for") ??
    request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim() ??
    "local"
  );
}

function normalizedWindow(key: string, now: number): RateWindow {
  const current = rateWindows.get(key);
  if (!current || now - current.minuteStartedAt >= 60_000)
    return {
      minuteCount: 0,
      minuteStartedAt: now,
      secondCount: 0,
      secondStartedAt: now,
    };
  if (now - current.secondStartedAt >= 1_000)
    return {
      ...current,
      secondCount: 0,
      secondStartedAt: now,
    };
  return { ...current };
}

function hasCapacity(window: RateWindow, minuteLimit: number): boolean {
  return window.minuteCount < minuteLimit && window.secondCount < 8;
}

function consumeWindow(key: string, window: RateWindow): void {
  rateWindows.set(key, {
    ...window,
    minuteCount: window.minuteCount + 1,
    secondCount: window.secondCount + 1,
  });
}

export function allowCatalogRequest(client: string, now = Date.now()): boolean {
  if (rateWindows.size > 10_000) {
    for (const [key, window] of rateWindows) {
      if (now - window.minuteStartedAt >= 60_000) rateWindows.delete(key);
    }
  }
  const clientKey = `client:${client}`;
  const clientWindow = normalizedWindow(clientKey, now);
  if (!hasCapacity(clientWindow, REQUESTS_PER_MINUTE)) return false;

  const globalWindow = normalizedWindow("global", now);
  if (!hasCapacity(globalWindow, 120)) return false;

  // Both checks and both increments are synchronous: a denied request mutates
  // neither quota, and no other request can interleave between them in-process.
  consumeWindow(clientKey, clientWindow);
  consumeWindow("global", globalWindow);
  return true;
}

async function readBoundedJson(response: Response, maximum: number) {
  const type = response.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("application/json"))
    throw new Error("RiftHunt devolvió un tipo de contenido inesperado.");
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maximum)
    throw new Error("La respuesta de RiftHunt supera el límite permitido.");
  if (!response.body) throw new Error("RiftHunt devolvió una respuesta vacía.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maximum) {
      await reader.cancel();
      throw new Error("La respuesta de RiftHunt supera el límite permitido.");
    }
    chunks.push(value);
  }
  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(body)) as unknown;
}

async function fetchRiftHunt(path: string, maximum: number): Promise<unknown> {
  const response = await fetch(`${RIFTHUNT_API}${path}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": PROJECT_USER_AGENT,
    },
    next: { revalidate: 86_400 },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok)
    throw new Error(`RiftHunt respondió con HTTP ${response.status}.`);
  return readBoundedJson(response, maximum);
}

export function fetchCatalog(): Promise<unknown> {
  return fetchRiftHunt("/bulk/cards", BULK_MAX_BYTES);
}

export function validPrintingId(value: string): boolean {
  return /^[A-Za-z0-9_-]{1,100}$/.test(value);
}

export function fetchCardDetail(printingId: string): Promise<unknown> {
  if (!validPrintingId(printingId))
    return Promise.reject(new Error("Identificador de impresión no válido."));
  return fetchRiftHunt(
    `/cards/${encodeURIComponent(printingId)}`,
    DETAIL_MAX_BYTES,
  );
}

export function catalogErrorResponse(error: unknown): Response {
  const message = error instanceof Error ? error.message : "Error desconocido.";
  const upstreamStatus = /HTTP (\d{3})/.exec(message)?.[1];
  const status = upstreamStatus === "404" ? 404 : 502;
  return Response.json(
    { error: "El catálogo no está disponible temporalmente." },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export function rateLimitResponse(): Response {
  return Response.json(
    { error: "Demasiadas peticiones al catálogo. Inténtalo más tarde." },
    {
      status: 429,
      headers: { "Cache-Control": "no-store", "Retry-After": "60" },
    },
  );
}
