import { defineFeature } from "./define";
import { storageConfig } from "@/shared/storage";
import autoFill from "@/utils/autoFill";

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

    const fieldSpecs: [string, string | undefined, boolean?][] = [
      ["invoiceNum", activeProvider?.invoiceNum],
      ["HSTRegistrationNumber", activeProvider?.hstNumber],
      ["provStreet", activeLocation?.streetAddress],
      ["provCity", activeLocation?.city],
      ["provCountryCode", activeLocation?.country],
      ["provProvince", activeLocation?.province || "ON"],
      ["provPostalCode", activeLocation?.postalCode],
      ["provPhoneNumber", activeLocation?.phoneNumber],
      ["provFaxNumber", activeLocation?.faxNumber],
      [
        "standardDesignation",
        activeProvider.designation &&
          `standardDesignation_${activeProvider.designation}`,
      ],
      ["providerSignature", activeProvider?.providerName],
      // FAF has no "Other" option in its designation list, only a free-text box.
      [
        "designationOther",
        activeProvider.designation === "Other"
          ? activeProvider.otherDesignation
          : undefined,
      ],
      [
        "designation",
        activeProvider.designation &&
          `designation_${activeProvider.designation}`,
      ],
      ["providerStreet", activeLocation?.streetAddress],
      ["providerCity", activeLocation?.city],
      ["providerCountryCode", activeLocation?.country],
      ["providerProvince", activeLocation?.province || "ON"],
      ["providerPostalCode", activeLocation?.postalCode],
      ["providerPhone", activeLocation?.phoneNumber],
      ["providerFax", activeLocation?.faxNumber],
    ];

    fieldSpecs.forEach(([suffix, value, overwrite]) => {
      if (!value) return;
      autoFill(`dataElements(${suffix})`, value, overwrite);
    });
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
