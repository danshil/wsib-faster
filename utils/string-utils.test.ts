import { describe, it, expect } from "vitest";
import { capitalizeFirstLetter } from "./string-utils";

describe("capitalizeFirstLetter", () => {
  it("capitalizes the first letter of a single word", () => {
    expect(capitalizeFirstLetter("hello")).toBe("Hello");
  });

  it("capitalizes each word after a space or dash", () => {
    expect(capitalizeFirstLetter("hello world")).toBe("Hello World");
    expect(capitalizeFirstLetter("john-smith")).toBe("John-Smith");
  });

  it("returns empty string for empty input", () => {
    expect(capitalizeFirstLetter("")).toBe("");
  });

  it("throws on non-string input", () => {
    // @ts-expect-error
    expect(() => capitalizeFirstLetter(123)).toThrow();
  });
});
