import { describe, it, expect } from "vitest";
import {
  createBackup,
  mergeByName,
  mergeMedications,
  readBackup,
} from "@/shared/backup";
import type { Medication } from "@/shared/medications";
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

const naproxen: Medication = {
  medication: "Naproxen",
  dose: "500mg",
  frequency: "BID",
  duration: "14 days",
};
const baclofen: Medication = {
  medication: "Baclofen",
  dose: "10mg",
  frequency: "TID",
  duration: "7 days",
};

const all = {
  providers: [provider("A")],
  locations: [location],
  medications: [baclofen, naproxen],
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
    expect(Object.keys(createBackup("medications", all).snapshot)).toEqual([
      "savedMedications",
    ]);
    expect(Object.keys(createBackup("features", all).snapshot)).toEqual([
      "settings",
    ]);
    expect(Object.keys(createBackup("snapshot", all).snapshot).sort()).toEqual([
      "savedLocations",
      "savedMedications",
      "savedProviders",
      "settings",
    ]);
  });

  it("round-trips saved medications on their own", () => {
    const file = JSON.parse(JSON.stringify(createBackup("medications", all)));
    expect(readBackup(file)).toEqual({
      medications: all.medications,
      needsFixing: [],
      skipped: 0,
      skippedMedications: 0,
    });
  });

  it("round-trips feature settings on their own", () => {
    const file = JSON.parse(JSON.stringify(createBackup("features", all)));
    expect(readBackup(file)).toEqual({
      settings: all.settings,
      needsFixing: [],
      skipped: 0,
      skippedMedications: 0,
    });
  });

  it("round-trips through readBackup", () => {
    const file = JSON.parse(JSON.stringify(createBackup("snapshot", all)));
    expect(readBackup(file)).toEqual({
      ...all,
      needsFixing: [],
      skipped: 0,
      skippedMedications: 0,
    });
  });
});

describe("saved medications in backups", () => {
  it("leaves them out of an old backup", () => {
    const file = createBackup("snapshot", all);
    delete file.snapshot.savedMedications;
    expect(readBackup(file).medications).toBeUndefined();
  });

  it("skips an entry that breaks the rules and keeps the rest", () => {
    const file = createBackup("snapshot", all);
    file.snapshot.savedMedications = [
      naproxen,
      { ...baclofen, medication: "x".repeat(21) },
    ];
    const read = readBackup(file);
    expect(read.medications).toEqual([naproxen]);
    // Counted apart from profiles, so the message names the right thing.
    expect(read.skipped).toBe(0);
    expect(read.skippedMedications).toBe(1);
  });

  it("merges without duplicates", () => {
    const { merged, added } = mergeMedications(
      [naproxen],
      [{ ...naproxen, medication: "NAPROXEN" }, baclofen]
    );
    expect(merged).toHaveLength(2);
    expect(added).toBe(1);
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

  it("keeps profiles that break a rule, and says what to fix", () => {
    const result = readBackup({
      type: "providers",
      snapshot: {
        savedProviders: [
          provider("Good"),
          provider("Bad", { invoiceNum: "x-1" }),
          { providerName: "No label" },
        ],
      },
    });
    expect(result.providers?.map((p) => p.profileName)).toEqual([
      "Good",
      "Bad",
    ]);
    expect(result.providers?.[1]?.invoiceNum).toBe("x-1"); // kept as it was
    expect(result.needsFixing).toEqual([
      {
        type: "provider",
        profileName: "Bad",
        problems: [expect.stringMatching(/^Invoice number: /)],
      },
    ]);
    expect(result.skipped).toBe(1); // no label: not a usable profile
  });

  it("imports a March 2026 snapshot with phone extensions (fictional values)", () => {
    const old = {
      type: "snapshot",
      exportDate: "2026-03-04T00:00:00.000Z",
      snapshot: {
        legalContent: "Disclaimer text",
        savedLocations: [
          {
            ...location,
            phoneNumber: "4165550100,12345",
            faxNumber: "4165550101",
          },
        ],
        savedLocations$: { v: 3 },
        savedProviders: [provider("A", { isDefault: true })],
        savedProviders$: { v: 3 },
      },
    };
    const result = readBackup(old);
    expect(result.locations).toHaveLength(1);
    expect(result.providers).toHaveLength(1);
    expect(result.needsFixing).toEqual([]);
    expect(result.skipped).toBe(0);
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

  it("keeps one profile per label from a file that repeats one", () => {
    const a1 = provider("A", { providerName: "First" });
    const a2 = provider("A", { providerName: "Second" });
    const { merged, added } = mergeByName([], [a1, a2]);
    expect(merged).toEqual([a2]);
    expect(added).toBe(1);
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
