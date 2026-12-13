import { defineFeature } from "./define";
import { storageConfig } from "@/shared/storage";
import autoFill from "@/utils/autoFill";
import { dataElement } from "@/portal/fields";
import type { Location, Provider } from "@/shared/schemas";

/**
 * The portal fields filled from a provider and location profile, as
 * [`dataElements(...)` suffix, value]. Form 8 and FAF name the same
 * fields differently, so both sets are listed; only those on the page are filled.
 */
export function profileFieldValues(
  provider: Provider,
  location: Location
): [string, string | undefined][] {
  // Only a Canadian address is assumed to be in Ontario when no province
  // was saved; a US address without a state is left for the user to choose.
  const province =
    location.province || (location.country === "CAN" ? "ON" : undefined);
  const designation = provider.designation;

  return [
    ["invoiceNum", provider.invoiceNum],
    ["HSTRegistrationNumber", provider.hstNumber],
    ["provStreet", location.streetAddress],
    ["provCity", location.city],
    ["provCountryCode", location.country],
    ["provProvince", province],
    ["provPostalCode", location.postalCode],
    ["provPhoneNumber", location.phoneNumber],
    ["provFaxNumber", location.faxNumber],
    [
      "standardDesignation",
      designation && `standardDesignation_${designation}`,
    ],
    ["providerSignature", provider.providerName],
    // FAF has no "Other" option in its designation list, only a free-text box.
    [
      "designationOther",
      designation === "Other" ? provider.otherDesignation : undefined,
    ],
    ["designation", designation && `designation_${designation}`],
    ["providerStreet", location.streetAddress],
    ["providerCity", location.city],
    ["providerCountryCode", location.country],
    ["providerProvince", province],
    ["providerPostalCode", location.postalCode],
    ["providerPhone", location.phoneNumber],
    ["providerFax", location.faxNumber],
  ];
}

export async function fillFieldsFromStorage() {
  try {
    const [
      loadedProviders,
      loadedLocations,
      lastProviderName,
      lastLocationName,
    ] = await Promise.all([
      storageConfig.savedProviders.getValue(),
      storageConfig.savedLocations.getValue(),
      storageConfig.lastProviderName.getValue(),
      storageConfig.lastLocationName.getValue(),
    ]);

    const activeProvider = lastProviderName
      ? loadedProviders.find((p) => p.profileName === lastProviderName)
      : loadedProviders.find((provider) => provider.isDefault);

    const activeLocation = lastLocationName
      ? loadedLocations.find((l) => l.profileName === lastLocationName)
      : loadedLocations.find((location) => location.isDefault);

    if (!activeProvider || !activeLocation) {
      return;
    }

    // The chosen profile replaces whatever is in the form, including the
    // address the portal pre-fills from WSIB's records.
    for (const [suffix, value] of profileFieldValues(
      activeProvider,
      activeLocation
    )) {
      if (value) autoFill(dataElement(suffix), value, { overwrite: true });
    }
  } catch (error) {
    console.log("Error loading and filling profiles:", error);
  }
}

export default defineFeature({
  id: "fillProviderLocation",
  label: "Auto-fill provider and location details from your saved profiles",
  defaultEnabled: true,
  run() {
    if (
      !document.querySelector(`[name="dataElements(invoiceNum)"]`) &&
      !document.querySelector(`[name="dataElements(providerSignature)"]`)
    ) {
      return;
    }
    fillFieldsFromStorage();
    // Re-fill when another profile is chosen in the side panel.
    storageConfig.lastProviderName.watch(fillFieldsFromStorage);
    storageConfig.lastLocationName.watch(fillFieldsFromStorage);
    storageConfig.savedProviders.watch(fillFieldsFromStorage);
    storageConfig.savedLocations.watch(fillFieldsFromStorage);
  },
});
