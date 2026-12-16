/** List rules for providers and locations (shared/profiles.ts). Fictional data. */
import { describe, it, expect, beforeEach } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { storageConfig } from "@/shared/storage";
import {
  emptyLocation,
  emptyProvider,
  locationSummary,
  makeDefault,
  providerSummary,
  removeProfile,
  restoreProfile,
  saveProfile,
  storeProfile,
} from "@/shared/profiles";
import {
  LocationSchema,
  ProviderSchema,
  type Location,
  type Provider,
} from "@/shared/schemas";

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

const location = (extra: Partial<Location> = {}) =>
  ({
    type: "location",
    profileName: "Clinic",
    streetAddress: "1 Test Rd",
    city: "Ottawa",
    postalCode: "K1A 0B1",
    country: "CAN",
    province: "ON",
    phoneNumber: "",
    faxNumber: "",
    isDefault: false,
    ...extra,
  }) satisfies Location;

const names = (list: { profileName: string }[]) =>
  list.map((p) => p.profileName);
const defaults = (list: { profileName: string; isDefault: boolean }[]) =>
  list.filter((p) => p.isDefault).map((p) => p.profileName);

describe("saveProfile", () => {
  const list = [provider("Alpha", { isDefault: true }), provider("Beta")];

  it("adds a new profile in label order", () => {
    const result = saveProfile(list, undefined, provider("Aardvark"));
    expect("list" in result && names(result.list)).toEqual([
      "Aardvark",
      "Alpha",
      "Beta",
    ]);
  });

  it("renames in place of the old one, re-sorted", () => {
    const result = saveProfile(list, "Alpha", provider("Zed"));
    expect("list" in result && names(result.list)).toEqual(["Beta", "Zed"]);
  });

  it("refuses a label another profile already has", () => {
    expect(saveProfile(list, "Beta", provider("Alpha"))).toEqual({
      error: 'A profile labelled "Alpha" already exists.',
    });
  });

  it("allows saving a profile under its own label", () => {
    const result = saveProfile(
      list,
      "Beta",
      provider("Beta", { hstNumber: "123456789RT0001" })
    );
    expect("list" in result).toBe(true);
  });

  it("keeps a single default", () => {
    const result = saveProfile(
      list,
      "Beta",
      provider("Beta", { isDefault: true })
    );
    expect("list" in result && defaults(result.list)).toEqual(["Beta"]);
  });
});

describe("makeDefault, removeProfile and restoreProfile", () => {
  const list = [provider("Alpha", { isDefault: true }), provider("Beta")];

  it("makes exactly one default", () => {
    expect(defaults(makeDefault(list, "Beta"))).toEqual(["Beta"]);
  });

  it("deletes and brings back the default", () => {
    const deleted = list[0]!;
    const after = removeProfile(list, "Alpha");
    expect(names(after)).toEqual(["Beta"]);
    const restored = restoreProfile(makeDefault(after, "Beta"), deleted);
    expect(names(restored)).toEqual(["Alpha", "Beta"]);
    expect(defaults(restored)).toEqual(["Alpha"]);
  });
});

describe("summaries", () => {
  it("names the provider and designation", () => {
    expect(providerSummary(provider("A"))).toBe("Dr Test · Physician");
    expect(providerSummary(provider("A", { designation: "Nurse" }))).toBe(
      "Dr Test · Registered Nurse (Extended Class)"
    );
  });

  it("shows the other designation when there is one", () => {
    expect(
      providerSummary(
        provider("A", {
          designation: "Other",
          otherDesignation: "Kinesiologist",
        })
      )
    ).toBe("Dr Test · Kinesiologist");
    expect(providerSummary(provider("A", { designation: "Other" }))).toBe(
      "Dr Test · Other"
    );
  });

  it("gives a short address", () => {
    expect(locationSummary(location())).toBe("1 Test Rd, Ottawa ON");
    expect(
      locationSummary(
        location({ country: "USA", province: "NY", city: "Buffalo" })
      )
    ).toBe("1 Test Rd, Buffalo NY, USA");
    expect(locationSummary(location({ streetAddress: "" }))).toBe("Ottawa ON");
  });
});

describe("empty profiles (for “Create new” and “Add”)", () => {
  it("save once the visible required fields are filled in", () => {
    expect(
      ProviderSchema.safeParse({
        ...emptyProvider,
        profileName: "New",
        providerName: "Dr New",
        designation: "Physician",
        invoiceNum: "12345",
      }).success
    ).toBe(true);
    expect(
      LocationSchema.safeParse({
        ...emptyLocation,
        profileName: "New",
        streetAddress: "1 Test Rd",
        city: "Ottawa",
        postalCode: "K1A 0B1",
      }).success
    ).toBe(true);
  });

  it("start in Ontario, Canada, and not as the default", () => {
    expect(emptyLocation).toMatchObject({ country: "CAN", province: "ON" });
    expect(emptyProvider.isDefault).toBe(false);
  });
});

describe("storeProfile", () => {
  const items = {
    profiles: storageConfig.savedLocations,
    lastName: storageConfig.lastLocationName,
  };

  beforeEach(async () => {
    fakeBrowser.reset();
    await items.profiles.setValue([
      location({ profileName: "Clinic A", isDefault: true }),
      location({ profileName: "Clinic B" }),
    ]);
  });

  it("keeps the chosen profile chosen when it is renamed", async () => {
    await items.lastName.setValue("Clinic B");
    await storeProfile(
      items,
      "Clinic B",
      location({ profileName: "Clinic B (Main)" })
    );
    expect(await items.lastName.getValue()).toBe("Clinic B (Main)");
  });

  it("leaves another chosen profile alone", async () => {
    await items.lastName.setValue("Clinic A");
    await storeProfile(items, "Clinic B", location({ profileName: "Renamed" }));
    expect(await items.lastName.getValue()).toBe("Clinic A");
  });

  it("stores nothing when the label is taken", async () => {
    const result = await storeProfile(
      items,
      "Clinic B",
      location({ profileName: "Clinic A" })
    );
    expect(result).toEqual({
      error: 'A profile labelled "Clinic A" already exists.',
    });
    expect(names(await items.profiles.getValue())).toEqual([
      "Clinic A",
      "Clinic B",
    ]);
  });
});
