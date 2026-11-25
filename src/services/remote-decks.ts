import type { Deck } from "../models/types";
import {
  duplicateDeck,
  type DeckQuery,
  type DeckRepository,
} from "./deck-repository";
import { parseDeck, prepareDeckForSave } from "./deck-validation";

export type RemoteDeckErrorCode =
  | "unauthorized"
  | "forbidden"
  | "invalid"
  | "network"
  | "remote";

export class RemoteDeckError extends Error {
  constructor(
    message: string,
    readonly code: RemoteDeckErrorCode,
  ) {
    super(message);
    this.name = "RemoteDeckError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

async function remoteRequest(
  path: string,
  expectedUserId: string,
  signal: AbortSignal | undefined,
  init?: RequestInit,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      cache: "no-store",
      signal,
      headers: {
        "X-Riftbound-User": expectedUserId,
        ...(init?.body === undefined ? {} : { "Content-Type": "application/json" }),
        ...init?.headers,
      },
    });
  } catch {
    throw new RemoteDeckError(
      "No se pudo conectar con la colección remota. Comprueba tu conexión.",
      "network",
    );
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.message === "string"
        ? payload.message
        : "No se pudo completar la operación remota.";
    const code: RemoteDeckErrorCode =
      response.status === 401
        ? "unauthorized"
        : response.status === 403
          ? "forbidden"
          : response.status === 400 || response.status === 422
            ? "invalid"
            : "remote";
    throw new RemoteDeckError(message, code);
  }
  return payload;
}

function parseDeckPayload(payload: unknown): Deck {
  if (!isRecord(payload) || !("deck" in payload)) {
    throw new RemoteDeckError("La respuesta remota no es válida.", "remote");
  }
  return parseDeck(payload.deck);
}

async function writeDeck(deck: Deck, expectedUserId: string, signal?: AbortSignal): Promise<Deck> {
  return parseDeckPayload(
    await remoteRequest("/api/decks", expectedUserId, signal, {
      method: "POST",
      body: JSON.stringify({ deck: parseDeck(deck) }),
    }),
  );
}

export function createRemoteDeckRepository(expectedUserId: string, signal?: AbortSignal): DeckRepository {
  if (!expectedUserId) throw new Error("Remote repositories require a verified user identity.");
  const inFlight = new Map<string, Promise<unknown>>();
  function once<T>(key: string, operation: () => Promise<T>): Promise<T> {
    const current = inFlight.get(key);
    if (current) return current as Promise<T>;
    const promise = operation().finally(() => inFlight.delete(key));
    inFlight.set(key, promise);
    return promise;
  }

  return {
    mode: "remote",
    async list(options: DeckQuery = {}) {
      const parameters = new URLSearchParams();
      if (options.query) parameters.set("query", options.query);
      if (options.sort) parameters.set("sort", options.sort);
      const suffix = parameters.size ? `?${parameters}` : "";
      const payload = await remoteRequest(`/api/decks${suffix}`, expectedUserId, signal);
      if (!isRecord(payload) || !Array.isArray(payload.decks)) {
        throw new RemoteDeckError("La respuesta remota no es válida.", "remote");
      }
      return payload.decks.map(parseDeck);
    },
    async get(id) {
      try {
        const payload = await remoteRequest(`/api/decks/${encodeURIComponent(id)}`, expectedUserId, signal);
        return parseDeckPayload(payload);
      } catch (error) {
        if (
          error instanceof RemoteDeckError &&
          error.code === "remote" &&
          error.message === "Mazo no encontrado."
        ) {
          return undefined;
        }
        throw error;
      }
    },
    async save(deck) {
      return once(`save:${deck.id}`, () => writeDeck(prepareDeckForSave(deck), expectedUserId, signal));
    },
    remove(id) {
      return once(`remove:${id}`, async () => {
        await remoteRequest(`/api/decks/${encodeURIComponent(id)}`, expectedUserId, signal, {
          method: "DELETE",
        });
      });
    },
    async duplicate(deck) {
      return once(`duplicate:${deck.id}`, () => writeDeck(duplicateDeck(parseDeck(deck)), expectedUserId, signal));
    },
    async importDecks(decks, options) {
      const validated = decks.map(parseDeck);
      if (options?.collision === "reject") {
        await remoteRequest("/api/decks/import", expectedUserId, signal, {
          method: "POST",
          body: JSON.stringify({ decks: validated }),
        });
        return validated.length;
      }
      const currentIds = new Set((await this.list()).map((deck) => deck.id));
      const pending = validated.map((deck) => {
        if (!currentIds.has(deck.id)) {
          currentIds.add(deck.id);
          return deck;
        }
        const id = crypto.randomUUID();
        currentIds.add(id);
        return { ...deck, id, name: `${deck.name} (importado)` };
      });
      await remoteRequest("/api/decks/import", expectedUserId, signal, {
        method: "POST",
        body: JSON.stringify({ decks: pending }),
      });
      return pending.length;
    },
    async exportDecks() {
      return this.list({ sort: "recent" });
    },
  };
}
