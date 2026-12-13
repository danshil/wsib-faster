import { describe, it, expect } from "vitest";
import { features, featuresForDisplay, isEnabled } from "@/features";

describe("feature registry", () => {
  it("has unique ids", () => {
    const ids = features.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("shows every feature that runs on the options page", () => {
    expect(new Set(featuresForDisplay)).toEqual(new Set(features));
  });

  it("uses the stored choice, else the feature's default", () => {
    const feature = { id: "x", defaultEnabled: true };
    expect(isEnabled({}, feature)).toBe(true);
    expect(isEnabled({ x: false }, feature)).toBe(false);
  });
});
