/**
 * Provider/location auto-fill (features/provider-location.ts) and the
 * profile schema's length limits, checked against the real portal fields.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { browser } from "wxt/browser";
import { storageConfig } from "@/shared/storage";
import {
  MaxLength,
  LocationSchema,
  ProviderSchema,
  type Location,
  type Provider,
} from "@/shared/schemas";
import {
  fillFieldsFromStorage,
  profileFieldValues,
} from "@/features/provider-location";
import { addProfilePicker } from "@/features/profile-picker";
import { loadPage, makeReadOnly, parsePage, type PageName } from "./portal";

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

describe("profile picker on the form page", () => {
  const second: Location = {
    ...location,
    profileName: "Branch",
    streetAddress: "2 Branch Ave",
    isDefault: false,
  };
  const picker = () =>
    document.getElementById("wsib-faster-profile-picker") as HTMLDivElement;
  const selects = () => picker().querySelectorAll<HTMLSelectElement>("select");

  beforeEach(async () => {
    await storageConfig.savedProviders.setValue([provider]);
    await storageConfig.savedLocations.setValue([location, second]);
  });

  it("lists the profiles with the ones in use selected", async () => {
    loadPage("form8HealthProfessional");
    await addProfilePicker();
    const [p, l] = selects();
    expect([...l!.options].map((o) => o.value)).toEqual([
      "Test clinic",
      "Branch",
    ]);
    expect(p!.value).toBe("Test provider");
    expect(l!.value).toBe("Test clinic");
    // Never submitted with the form.
    expect(p!.name).toBe("");
    expect(l!.name).toBe("");
  });

  it("choosing a location stores it, and the form refills from it", async () => {
    loadPage("fafHealthProfessional");
    await addProfilePicker();
    const l = selects()[1]!;
    l.value = "Branch";
    l.dispatchEvent(new Event("change"));
    await vi.waitFor(async () =>
      expect(await storageConfig.lastLocationName.getValue()).toBe("Branch")
    );
    await fillFieldsFromStorage();
    expect(field("providerStreet").value).toBe("2 Branch Ave");
  });

  it("follows a choice made in the side panel", async () => {
    loadPage("form8HealthProfessional");
    await addProfilePicker();
    await storageConfig.lastLocationName.setValue("Branch");
    await vi.waitFor(() => expect(selects()[1]!.value).toBe("Branch"));
  });

  it("does not appear when the page is shown read-only", async () => {
    loadPage("form8HealthProfessional");
    makeReadOnly();
    await addProfilePicker();
    expect(picker()).toBeNull();
  });

  it("only appears on pages with provider details, once", async () => {
    loadPage("form8Clinical");
    await addProfilePicker();
    expect(picker()).toBeNull();

    loadPage("form8HealthProfessional");
    await addProfilePicker();
    await addProfilePicker();
    expect(
      document.querySelectorAll("#wsib-faster-profile-picker")
    ).toHaveLength(1);
  });

  it("offers Add provider and Add location when none are saved", async () => {
    await storageConfig.savedProviders.setValue([]);
    await storageConfig.savedLocations.setValue([]);
    const sendMessage = vi
      .spyOn(browser.runtime, "sendMessage")
      .mockResolvedValue(undefined);
    loadPage("form8HealthProfessional");
    await addProfilePicker();

    expect(picker()).not.toBeNull();
    expect(picker().hidden).toBe(false);
    const buttons = [...picker().querySelectorAll("button")];
    expect(buttons.map((b) => b.textContent)).toEqual([
      "Add provider",
      "Add location",
    ]);
    // A button inside the portal's form must never submit it.
    expect(buttons.every((b) => b.type === "button")).toBe(true);

    buttons[0]!.click();
    expect(sendMessage).toHaveBeenCalledWith({ type: "openSidePanel" });
  });

  it("marks a profile that needs fixing", async () => {
    await storageConfig.savedProviders.setValue([
      provider,
      { ...provider, profileName: "Bad", providerName: "D".repeat(40) },
    ]);
    loadPage("form8HealthProfessional");
    await addProfilePicker();
    const bad = [...selects()[0]!.options].find((o) => o.value === "Bad")!;
    expect(bad.textContent).toBe("Bad (needs fixing)");
    expect(bad.disabled).toBe(true);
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

describe("profiles that need fixing", () => {
  it("does not fill from the default instead of a chosen profile that needs fixing", async () => {
    // The user chose "Bad": another provider's name must not go on the form.
    const bad: Provider = {
      ...provider,
      profileName: "Bad",
      providerName: "D".repeat(40),
      isDefault: false,
    };
    loadPage("form8TreatmentAndRtw");
    const before = field("providerSignature").value;
    await storageConfig.savedProviders.setValue([provider, bad]);
    await storageConfig.savedLocations.setValue([location]);
    await storageConfig.lastProviderName.setValue("Bad");
    await fillFieldsFromStorage();
    expect(field("providerSignature").value).toBe(before);
  });

  it("keeps a provider choosable when a location with its label needs fixing", async () => {
    await storageConfig.savedProviders.setValue([provider]);
    await storageConfig.savedLocations.setValue([
      location,
      {
        ...location,
        profileName: provider.profileName,
        streetAddress: "S".repeat(40),
        isDefault: false,
      },
    ]);
    loadPage("form8HealthProfessional");
    await addProfilePicker();
    const [p, l] = document
      .getElementById("wsib-faster-profile-picker")!
      .querySelectorAll("select");
    const option = (s: HTMLSelectElement) =>
      [...s.options].find((o) => o.value === provider.profileName)!;
    expect(option(p!).disabled).toBe(false);
    expect(option(l!).disabled).toBe(true);
  });

  it("does not fill from a chosen profile that needs fixing", async () => {
    // e.g. imported from an old backup: the portal box takes 25 characters.
    const bad: Provider = {
      ...provider,
      profileName: "Bad",
      providerName: "D".repeat(40),
    };
    loadPage("form8TreatmentAndRtw");
    const before = field("providerSignature").value;
    await storageConfig.lastProviderName.setValue("Bad");
    await fillWith(bad);
    expect(field("providerSignature").value).toBe(before);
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

describe("phone numbers", () => {
  it("accept an extension beyond the portal box's 15 characters", () => {
    const withExtension = "4165550100,12345"; // 16 characters, fictional
    expect(
      LocationSchema.safeParse({ ...location, phoneNumber: withExtension })
        .success
    ).toBe(true);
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
    // Not phone/fax: WSIB accepts more than the boxes' 15 (see MaxLength).
  ];

  it.each(targets)("%s fits %s → %s", (key, page, name) => {
    const input = parsePage(page).querySelector<HTMLInputElement>(
      `input[name="dataElements(${name})"]`
    )!;
    expect(input.maxLength).toBeGreaterThan(0);
    expect(MaxLength[key]).toBeLessThanOrEqual(input.maxLength);
  });
});
