import { describe, it, expect } from "vitest";
import { createBackup, mergeByName, readBackup } from "@/shared/backup";
import type { Location, Provider } from "@/shared/schemas";

const provider = (profileName: string, extra: Partial<Provider> = {}) =>
  ({
    type: "provider",
    profileName,
    providerName: "Dr Test",
    designation: "Physician",
    invoiceNum: "123456789",
    hstNumber: "",
    isDefault: false,
    ...extra,
  }) satisfies Provider;

const location: Location = {
  type: "location",
  profileName: "Clinic",
  streetAddress: "1 Test Rd",
  city: "Ottawa",
  postalCode: "K1A 0B1",
  country: "CAN",
  province: "ON",
  phoneNumber: "",
  faxNumber: "",
  isDefault: true,
};

const all = {
  providers: [provider("A")],
  locations: [location],
  settings: { autoSign: false },
};

describe("createBackup", () => {
  it("exports only what was asked for", () => {
    expect(Object.keys(createBackup("providers", all).snapshot)).toEqual([
      "savedProviders",
    ]);
    expect(Object.keys(createBackup("locations", all).snapshot)).toEqual([
      "savedLocations",
    ]);
    expect(Object.keys(createBackup("snapshot", all).snapshot).sort()).toEqual([
      "savedLocations",
      "savedProviders",
      "settings",
    ]);
  });

  it("round-trips through readBackup", () => {
    const file = JSON.parse(JSON.stringify(createBackup("snapshot", all)));
    expect(readBackup(file)).toEqual({ ...all, skipped: 0 });
  });
});

describe("readBackup", () => {
  it("rejects files that are not backups", () => {
    expect(() => readBackup({ hello: 1 })).toThrow(/not a WSIB Faster backup/);
  });

  it("reads old backups that stored profiles as a name map without a type", () => {
    const { type: _type, ...untyped } = provider("Old");
    const result = readBackup({
      type: "providers",
      snapshot: { savedProviders: { Old: untyped }, savedProviders$: { v: 1 } },
    });
    expect(result.providers).toEqual([provider("Old")]);
  });

  it("skips invalid profiles and counts them", () => {
    const result = readBackup({
      type: "providers",
      snapshot: {
        savedProviders: [
          provider("Good"),
          provider("Bad", { invoiceNum: "x-1" }),
        ],
      },
    });
    expect(result.providers?.map((p) => p.profileName)).toEqual(["Good"]);
    expect(result.skipped).toBe(1);
  });
});

describe("mergeByName", () => {
  it("adds new profiles, replaces same-named ones and keeps the rest", () => {
    const existing = [provider("A"), provider("B", { providerName: "Old" })];
    const incoming = [provider("B", { providerName: "New" }), provider("C")];
    const { merged, added, replaced } = mergeByName(existing, incoming);
    expect(merged.map((p) => [p.profileName, p.providerName])).toEqual([
      ["A", "Dr Test"],
      ["B", "New"],
      ["C", "Dr Test"],
    ]);
    expect({ added, replaced }).toEqual({ added: 1, replaced: 1 });
  });

  it("keeps a single default", () => {
    const { merged } = mergeByName(
      [provider("A", { isDefault: true })],
      [provider("B", { isDefault: true })]
    );
    expect(merged.filter((p) => p.isDefault).map((p) => p.profileName)).toEqual(
      ["B"]
    );
  });
});
