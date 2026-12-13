/**
 * Provider/location auto-fill (features/provider-location.ts) and the
 * profile schema's length limits, checked against the real portal fields.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { storageConfig } from "@/shared/storage";
import {
  MaxLength,
  ProviderSchema,
  type Location,
  type Provider,
} from "@/shared/schemas";
import {
  fillFieldsFromStorage,
  profileFieldValues,
} from "@/features/provider-location";
import { loadPage, parsePage, type PageName } from "./portal";

// Fictional test profiles.
const provider: Provider = {
  type: "provider",
  profileName: "Test provider",
  providerName: "Dr Test Person",
  designation: "Physician",
  invoiceNum: "123456789",
  hstNumber: "123456789RT0001",
  isDefault: true,
};

const location: Location = {
  type: "location",
  profileName: "Test clinic",
  streetAddress: "1 Test Rd",
  city: "Ottawa",
  postalCode: "K1A 0B1",
  country: "CAN",
  province: "ON",
  phoneNumber: "613-555-0100",
  faxNumber: "613-555-0101",
  isDefault: true,
};

const field = <T extends Element = HTMLInputElement>(name: string) =>
  document.querySelector<T>(`[name="dataElements(${name})"]`)!;

async function fillWith(p: Provider, l: Location = location) {
  await storageConfig.savedProviders.setValue([p]);
  await storageConfig.savedLocations.setValue([l]);
  await fillFieldsFromStorage();
}

beforeEach(() => {
  fakeBrowser.reset();
});

describe("Form 8, Health Professional page", () => {
  it("fills empty fields from the default profiles", async () => {
    loadPage("form8HealthProfessional");
    await fillWith(provider);

    expect(field("invoiceNum").value).toBe("123456789");
    expect(field("HSTRegistrationNumber").value).toBe("123456789RT0001");
    expect(field("provPhoneNumber").value).toBe("613-555-0100");
    expect(field("provFaxNumber").value).toBe("613-555-0101");
  });

  it("replaces the address the portal pre-filled with the chosen location", async () => {
    loadPage("form8HealthProfessional");
    // The portal pre-fills the address registered with WSIB...
    expect(field("provStreet").value).toBe("100 EXAMPLE ST UNIT 1");
    await fillWith(provider);
    // ...and the selected location profile wins (it is filled with overwrite: true).
    expect(field("provStreet").value).toBe("1 Test Rd");
    expect(field("provCity").value).toBe("Ottawa");
  });

  it("re-fills when a different profile is selected in the side panel", async () => {
    loadPage("form8HealthProfessional");
    await fillWith(provider);
    await fillWith({ ...provider, invoiceNum: "987654321" });
    expect(field("invoiceNum").value).toBe("987654321");
  });
});

describe("province fallback", () => {
  const province = (l: Location) =>
    Object.fromEntries(profileFieldValues(provider, l)).provProvince;

  it("assumes Ontario for a Canadian address with no province", () => {
    expect(province({ ...location, province: "" })).toBe("ON");
  });

  it("leaves the state empty for a US address with no state", () => {
    expect(
      province({ ...location, country: "USA", province: "" })
    ).toBeUndefined();
  });

  it("keeps a saved state", () => {
    expect(province({ ...location, country: "USA", province: "NY" })).toBe(
      "NY"
    );
  });
});

describe("Form 8, Treatment and RTW page", () => {
  it("fills the signature and designation", async () => {
    loadPage("form8TreatmentAndRtw");
    await fillWith(provider);
    expect(field("providerSignature").value).toBe("Dr Test Person");
    expect(field<HTMLSelectElement>("standardDesignation").value).toBe(
      "standardDesignation_Physician"
    );
  });
});

describe("FAF, Health Professional page", () => {
  it("fills designation, signature and contact details", async () => {
    loadPage("fafHealthProfessional");
    await fillWith(provider);
    expect(field<HTMLSelectElement>("designation").value).toBe(
      "designation_Physician"
    );
    expect(field("providerSignature").value).toBe("Dr Test Person");
    expect(field("providerPhone").value).toBe("613-555-0100");
    expect(field("designationOther").value).toBe("");
  });

  it("writes an 'Other' designation into the free-text box", async () => {
    loadPage("fafHealthProfessional");
    await fillWith({
      ...provider,
      designation: "Other",
      otherDesignation: "Occupational Therapist",
    });
    expect(field("designationOther").value).toBe("Occupational Therapist");
  });
});

describe("invoice number", () => {
  const valid = (invoiceNum: string) =>
    ProviderSchema.safeParse({ ...provider, invoiceNum }).success;

  it("accepts up to 11 letters or numbers, or nothing", () => {
    expect(valid("")).toBe(true);
    expect(valid("123456789")).toBe(true);
    expect(valid("INV12345678")).toBe(true);
  });

  it("rejects more than 11 characters or other symbols", () => {
    expect(valid("INV123456789")).toBe(false);
    expect(valid("INV-0001")).toBe(false);
  });
});

describe("profile schema limits match the portal's maxlength", () => {
  // schema limit -> every portal field it is written into
  const targets: [keyof typeof MaxLength, PageName, string][] = [
    ["invoiceNum", "form8HealthProfessional", "invoiceNum"],
    ["invoiceNum", "fafHealthProfessional", "invoiceNum"],
    ["providerName", "form8TreatmentAndRtw", "providerSignature"],
    ["providerName", "fafHealthProfessional", "providerSignature"],
    ["otherDesignation", "fafHealthProfessional", "designationOther"],
    ["streetAddress", "form8HealthProfessional", "provStreet"],
    ["streetAddress", "fafHealthProfessional", "providerStreet"],
    ["city", "form8HealthProfessional", "provCity"],
    ["city", "fafHealthProfessional", "providerCity"],
    ["postalCode", "form8HealthProfessional", "provPostalCode"],
    ["postalCode", "fafHealthProfessional", "providerPostalCode"],
    ["phone", "form8HealthProfessional", "provPhoneNumber"],
    ["phone", "form8HealthProfessional", "provFaxNumber"],
    ["phone", "fafHealthProfessional", "providerPhone"],
    ["phone", "fafHealthProfessional", "providerFax"],
  ];

  it.each(targets)("%s fits %s → %s", (key, page, name) => {
    const input = parsePage(page).querySelector<HTMLInputElement>(
      `input[name="dataElements(${name})"]`
    )!;
    expect(input.maxLength).toBeGreaterThan(0);
    expect(MaxLength[key]).toBeLessThanOrEqual(input.maxLength);
  });
});
