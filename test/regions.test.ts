/**
 * The side panel offers only countries, provinces and states the portal
 * accepts, with the portal's codes. A code the portal lacks would be filled
 * into its <select> as nothing at all.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { CountryData, ProvinceData, StateData } from "@/shared/types";
import { storageConfig } from "@/shared/storage";
import type { Location, Provider } from "@/shared/schemas";
import defaultValues from "@/features/default-values";
import { changeCountrySelections } from "@/features/country-order";
import { fillFieldsFromStorage } from "@/features/provider-location";
import { countrySelectIds } from "@/portal/fields";
import {
  addPortalProvinceScript,
  loadPage,
  parsePage,
  regions,
} from "./portal";

const value = (name: string) =>
  document.querySelector<HTMLSelectElement>(`[name="dataElements(${name})"]`)!
    .value;

describe("region lists match the portal", () => {
  it("countries", () => {
    expect(new Map(Object.entries(CountryData))).toEqual(
      new Map(regions.countries)
    );
  });

  it("countries match the captured country selects", () => {
    const select = parsePage("form8WorkerDetails").querySelector(
      'select[name="dataElements(countryCode)"]'
    )!;
    const codes = [...select.querySelectorAll("option")]
      .map((o) => o.getAttribute("value"))
      .filter(Boolean);
    expect(new Set(codes)).toEqual(new Set(Object.keys(CountryData)));
  });

  it("Canadian provinces and territories", () => {
    expect(Object.entries(ProvinceData).sort()).toEqual(
      [...regions.provinces.CAN!].sort()
    );
  });

  it("US states and territories", () => {
    expect(Object.entries(StateData).sort()).toEqual(
      [...regions.provinces.USA!].sort()
    );
  });
});

describe("province is set after the portal refills the list", () => {
  beforeEach(() => fakeBrowser.reset());

  it("new Form 8: country defaults to Canada and province to Ontario", async () => {
    loadPage("form8WorkerDetails");
    addPortalProvinceScript();
    // As captured: no country chosen, so the list holds only the placeholder.
    expect(value("countryCode")).toBe("");

    countrySelectIds.forEach(changeCountrySelections);
    await defaultValues.run({});

    expect(value("countryCode")).toBe("CAN");
    expect(value("province")).toBe("ON");
  });

  it("new FAF: worker and employer default to Canada and Ontario", async () => {
    loadPage("fafWorkerDetails");
    addPortalProvinceScript();
    countrySelectIds.forEach(changeCountrySelections);
    await defaultValues.run({});

    for (const who of ["worker", "employer"]) {
      expect(value(`${who}CountryCode`), who).toBe("CAN");
      expect(value(`${who}Province`), who).toBe("ON");
    }
  });

  it("a US location fills its state after the country", async () => {
    const provider: Provider = {
      type: "provider",
      profileName: "P",
      providerName: "Dr Test",
      designation: "Physician",
      invoiceNum: "",
      hstNumber: "",
      isDefault: true,
    };
    const location: Location = {
      type: "location",
      profileName: "L",
      streetAddress: "1 Main St",
      city: "Buffalo",
      postalCode: "14201",
      country: "USA",
      province: "NY",
      phoneNumber: "",
      faxNumber: "",
      isDefault: true,
    };
    await storageConfig.savedProviders.setValue([provider]);
    await storageConfig.savedLocations.setValue([location]);

    for (const page of [
      "form8HealthProfessional",
      "fafHealthProfessional",
    ] as const) {
      loadPage(page);
      addPortalProvinceScript();
      await fillFieldsFromStorage();
      const [country, province] =
        page === "form8HealthProfessional"
          ? ["provCountryCode", "provProvince"]
          : ["providerCountryCode", "providerProvince"];
      expect(value(country), page).toBe("USA");
      expect(value(province), page).toBe("NY");
    }
  });
});
