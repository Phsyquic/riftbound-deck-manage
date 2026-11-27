import { describe, expect, it } from "vitest";
import { parseDecklist, sectionHeader } from "../src/services/parser";
import { suggestCards } from "../src/services/catalog";
import type { Card } from "../src/models/types";
import {
  jarvanDecklist,
  jarvanExpected,
  jarvanSplitDecklist,
} from "./fixtures/jarvan-deck";

const cards: Card[] = jarvanExpected
  .map(([section, , name], i) => ({
    id: String(i),
    name: name.replace("Jarvaniv", "Jarvan IV"),
    aliases: [name.replace("Jarvaniv", "Jarvan IV")],
    type:
      section === "legend"
        ? "Legend"
        : section === "runes"
          ? "Rune"
          : section === "battlefields"
            ? "Battlefield"
            : "Unit",
    supertype: "",
    domains: [],
    text: "",
  }))
  .filter((card, i, all) => all.findIndex((c) => c.name === card.name) === i);

describe("listas copiadas con Markdown", () => {
  it.each(["markdown", "texto plano", "CRLF"])(
    "importa la lista completa de Jarvan en %s",
    (format) => {
      const text =
        format === "texto plano"
          ? jarvanDecklist.replaceAll("**", "")
          : format === "CRLF"
            ? jarvanDecklist.replaceAll("\n", "\r\n")
            : jarvanDecklist;
      const entries = parseDecklist(text, cards);
      expect(entries.map((e) => [e.section, e.quantity, e.name])).toEqual(
        jarvanExpected,
      );
      expect(
        Object.fromEntries(
          [
            "legend",
            "champion",
            "main",
            "runes",
            "battlefields",
            "sideboard",
          ].map((section) => [
            section,
            entries
              .filter((e) => e.section === section)
              .reduce((sum, e) => sum + e.quantity, 0),
          ]),
        ),
      ).toEqual({
        legend: 1,
        champion: 0,
        main: 40,
        runes: 12,
        battlefields: 3,
        sideboard: 10,
      });
      expect(entries.filter((e) => !e.cardId).map((e) => e.name)).toEqual([
        "Jarvaniv, Exemplar of Demacia",
      ]);
    },
  );
  it("conserva el error de Jarvaniv y propone su corrección sin aplicarla", () => {
    const entry = parseDecklist(jarvanDecklist, cards)[0];
    expect(entry.original).toBe("**1x**Jarvaniv, Exemplar of Demacia");
    expect(entry.name).toBe("Jarvaniv, Exemplar of Demacia");
    expect(entry.cardId).toBeUndefined();
    expect(suggestCards(entry.name, cards)[0].name).toBe(
      "Jarvan IV, Exemplar of Demacia",
    );
  });
  it.each([
    "**3x**Call to Glory",
    "**3x Call to Glory**",
    "**3x** **Call to Glory**",
    "__3x__Call to Glory",
    "*3x*Call to Glory",
    "`3x`Call to Glory",
    "**`3x`**Call to Glory",
    "- **3x**Call to Glory",
    "* **3x**Call to Glory",
    "> **3x**Call to Glory",
    "**3×**Call to Glory",
    "Call to Glory **x3**",
  ])("interpreta cantidades y formato: %s", (line) => {
    const entries = parseDecklist(line, cards);
    expect(entries).toMatchObject([
      { quantity: 3, name: "Call to Glory", original: line },
    ]);
    expect(entries[0].cardId).toBeDefined();
  });
  it.each([
    "**Rune Deck (12)**",
    "__Rune Deck (12)__",
    "## **Rune Deck (12)**",
    "Rune Deck: 12",
    "RuneDeck",
    "[Rune Deck]",
    "> **Rune Deck (12)**",
  ])("reconoce el alias de runas: %s", (header) => {
    expect(sectionHeader(header)).toBe("runes");
  });
  it("no elimina líneas desconocidas ni usa el conteo del encabezado como cantidad", () => {
    const entries = parseDecklist(
      "**Main Deck (40)**\n**3x**Call to Glory\n**Carta desconocida**\n**0x**Call to Glory",
      cards,
    );
    expect(entries.map((e) => [e.name, e.quantity])).toEqual([
      ["Call to Glory", 3],
      ["Carta desconocida", 1],
      ["0xCall to Glory", 1],
    ]);
    expect(entries[1].cardId).toBeUndefined();
  });
});

describe("cantidades y nombres en líneas separadas del portapapeles", () => {
  it.each([
    jarvanSplitDecklist,
    jarvanSplitDecklist.replaceAll("\n", "\r\n"),
    jarvanSplitDecklist.replaceAll("\n", "\r"),
    jarvanSplitDecklist.replaceAll("\n", "\n\n"),
    jarvanDecklist.replace(/^(\*\*\d+x\*\*)(.+)$/gm, "$1\n$2"),
  ])(
    "conserva todas las cantidades, nombres y secciones de Jarvan (%#)",
    (text) => {
      const entries = parseDecklist(text, cards);
      expect(entries.map((e) => [e.section, e.quantity, e.name])).toEqual(
        jarvanExpected,
      );
      expect(
        entries
          .filter((e) => e.section === "main")
          .reduce((sum, e) => sum + e.quantity, 0),
      ).toBe(40);
      expect(entries.filter((e) => !e.cardId).map((e) => e.name)).toEqual([
        "Jarvaniv, Exemplar of Demacia",
      ]);
    },
  );
  it.each(["3x", "3X", "3×", "3 x", "3", "**3x**"])(
    "une %s con la carta siguiente y conserva el original",
    (quantity) => {
      const text = `${quantity}\n\nCall to Glory`;
      const entries = parseDecklist(text, cards);
      expect(entries).toMatchObject([
        { name: "Call to Glory", quantity: 3, original: text },
      ]);
      expect(entries[0].cardId).toBeDefined();
    },
  );
  it("reproduce la captura: no convierte 3x y 2x en cartas adicionales", () => {
    const entries = parseDecklist(
      "Main Deck\n3x\nCall to Glory\n2x\nConcert Poster",
      cards,
    );
    expect(entries.map((e) => [e.name, e.quantity])).toEqual([
      ["Call to Glory", 3],
      ["Concert Poster", 2],
    ]);
    expect(entries.every((e) => e.cardId)).toBe(true);
  });
  it("mantiene cantidades huérfanas sin cruzar encabezados", () => {
    const entries = parseDecklist(
      "Main Deck\n3x\nRune Deck (12)\n8x\nBody Rune\n4x",
      cards,
    );
    expect(entries.map((e) => [e.section, e.name, e.quantity])).toEqual([
      ["main", "3x", 1],
      ["runes", "Body Rune", 8],
      ["runes", "4x", 1],
    ]);
    expect(entries.filter((e) => !e.cardId).map((e) => e.name)).toEqual([
      "3x",
      "4x",
    ]);
  });
  it.each(["2x Call to Glory", "Call to Glory x2", "2x\nCall to Glory"])(
    "no absorbe otra cantidad: %s",
    (next) => {
      const entries = parseDecklist(`3x\n${next}`, cards);
      expect(entries.map((e) => [e.name, e.quantity])).toEqual([
        ["3x", 1],
        ["Call to Glory", 2],
      ]);
    },
  );
  it("conserva nombres desconocidos e importaciones sin catálogo para revisión", () => {
    const entries = parseDecklist(
      "3x\nCall to Glory\n2x\nNombre mal escrito",
      [],
    );
    expect(entries.map((e) => [e.name, e.quantity, e.cardId])).toEqual([
      ["Call to Glory", 3, undefined],
      ["Nombre mal escrito", 2, undefined],
    ]);
  });
  it("no convierte una cantidad cero separada en una unidad", () => {
    expect(parseDecklist("0x\nCall to Glory", cards)).toMatchObject([
      { name: "0 Call to Glory", quantity: 1, original: "0x\nCall to Glory" },
    ]);
  });

  it("preserva cantidades fuera de rango sin crear entradas no persistibles", () => {
    const entries = parseDecklist("0x Call to Glory\n1000 Call to Glory", cards);
    expect(entries.map(({ quantity, name, cardId }) => [quantity, name, cardId])).toEqual([
      [1, "0x Call to Glory", undefined],
      [1, "1000 Call to Glory", undefined],
    ]);
  });

  it("no interpreta propiedades heredadas como secciones y reconoce Campeón", () => {
    expect(sectionHeader("constructor")).toBeUndefined();
    expect(sectionHeader("## Campeón")).toBe("champion");
  });

  it("normaliza espacios unicode y conserva el original para revisión", () => {
    const line = "3×\u00a0Get\u00a0Excited!";
    expect(parseDecklist(line, cards)[0]).toMatchObject({
      quantity: 3,
      name: "Get Excited!",
      original: line,
    });
  });
});
