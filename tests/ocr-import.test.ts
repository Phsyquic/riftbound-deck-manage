import { expect, it } from "vitest";
import { shouldApplyOcrResult } from "../src/services/ocr-import";

it("nunca reemplaza texto existente al terminar el OCR", () => {
  expect(shouldApplyOcrResult("3 Carta manual", 2, 2)).toBe(false);
});

it("descarta un resultado OCR si el usuario editó durante el procesamiento", () => {
  expect(shouldApplyOcrResult("", 2, 3)).toBe(false);
});

it("conserva el resultado OCR para revisión cuando el texto estaba vacío", () => {
  expect(shouldApplyOcrResult("", 2, 2)).toBe(true);
});
