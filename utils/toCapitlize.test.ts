import { describe, it, expect } from "vitest";

describe("toCapitlize", () => {
  it("capitalizes the first letter of a single word", () => {
    expect(toCapitlize("hello")).toBe("Hello");
  });

  it("capitalizes each word after a space or dash", () => {
    expect(toCapitlize("hello world")).toBe("Hello World");
    expect(toCapitlize("john-smith")).toBe("John-Smith");
  });

  it("returns empty string for empty input", () => {
    expect(toCapitlize("")).toBe("");
  });

  it("throws on non-string input", () => {
    // @ts-expect-error
    expect(() => toCapitlize(123)).toThrow();
  });
});
