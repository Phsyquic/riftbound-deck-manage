import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "../src/lib/redirects";

describe("redirecciones de autenticación", () => {
  it("conserva rutas internas válidas", () => {
    expect(safeRedirectPath("/cuenta/restablecer?paso=1#formulario")).toBe(
      "/cuenta/restablecer?paso=1#formulario",
    );
  });

  it.each([
    "https://attacker.invalid/robo",
    "//attacker.invalid/robo",
    "javascript:alert(1)",
    "cuenta",
    "",
  ])("rechaza destinos externos o ambiguos: %s", (value) => {
    expect(safeRedirectPath(value)).toBe("/cuenta");
  });
});
