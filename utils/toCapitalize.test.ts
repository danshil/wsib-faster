import toCapitalize from "./toCapitalize";
import { describe, it, expect } from "vitest";

describe("toCapitalize", () => {
  it("capitalizes the first letter of a single word", () => {
    expect(toCapitalize("hello")).toBe("Hello");
  });

  it("capitalizes each word after a space or dash", () => {
    expect(toCapitalize("hello world")).toBe("Hello World");
    expect(toCapitalize("john-smith")).toBe("John-Smith");
  });

  it("returns empty string for empty input", () => {
    expect(toCapitalize("")).toBe("");
  });

  it("throws on non-string input", () => {
    // @ts-expect-error -- deliberately the wrong type, to check it throws
    expect(() => toCapitalize(123)).toThrow();
  });
});
