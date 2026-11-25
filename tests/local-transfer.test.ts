import { describe, expect, it } from "vitest";
import type { Deck } from "../src/models/types";
import { previewLocalTransfer } from "../src/services/local-transfer";

function deck(id: string, name = "Local", entryId = `${id}-entry`): Deck {
  return {
    id,
    name,
    legend: "Ahri",
    notes: "línea uno\nlínea dos",
    sourceText: "Legend\n1 Ahri\n\nMain Deck\n3 Charm",
    createdAt: "2026-11-20T10:00:00.000Z",
    updatedAt: "2026-11-21T10:00:00.000Z",
    entries: [
      {
        id: entryId,
        section: "main",
        quantity: 3,
        name: "Charm",
        cardId: "card-charm",
        original: "3 Charm\ntexto original",
      },
    ],
  };
}

describe("vista previa de transferencia local", () => {
  it("acepta una colección vacía", () => {
    expect(previewLocalTransfer([], [])).toEqual([]);
  });

  it("marca como seleccionables uno y varios mazos nuevos sin alterar sus datos", () => {
    const local = [deck("one"), deck("two", "Segundo")];
    const preview = previewLocalTransfer(local, []);
    expect(preview.map(({ status }) => status)).toEqual(["ready", "ready"]);
    expect(preview.map(({ deck: value }) => value)).toEqual(local);
    expect(local[0]?.entries[0]?.original).toBe("3 Charm\ntexto original");
  });

  it("distingue duplicados exactos, duplicados de contenido y colisiones", () => {
    const exact = deck("exact");
    const sameContent = {
      ...deck("remote-copy", "Mismo", "remote-entry"),
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-02-01T00:00:00.000Z",
    };
    const collision = deck("collision", "Remoto diferente");
    const local = [
      exact,
      deck("local-copy", "Mismo", "local-entry"),
      deck("collision", "Local diferente"),
      deck("fresh", "Nuevo"),
    ];
    expect(
      previewLocalTransfer(local, [exact, sameContent, collision]).map(
        ({ status }) => status,
      ),
    ).toEqual(["duplicate", "duplicate", "collision", "ready"]);
  });
});
