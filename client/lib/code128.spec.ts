import { describe, expect, it } from "vitest";
import { canEncodeCode128, code128Symbols, encodeCode128 } from "./code128";

describe("code128", () => {
  it("calcula el dígito de control en el juego B", () => {
    expect(code128Symbols("PJJ123C")).toEqual([104, 48, 42, 42, 17, 18, 19, 35, 55, 106]);
  });

  it("usa el juego C para números de longitud par", () => {
    expect(code128Symbols("1234")).toEqual([105, 12, 34, 82, 106]);
  });

  it("mide 11 módulos por símbolo más la parada y el silencio", () => {
    expect(encodeCode128("AB").width).toBe(10 + 11 * 4 + 13 + 10);
  });

  it("rechaza caracteres fuera de ASCII", () => {
    expect(canEncodeCode128("AÑO")).toBe(false);
  });
});
