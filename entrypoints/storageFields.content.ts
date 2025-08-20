import { autoFill } from "@/utils/scripts";
import { storageConfig } from "@/assets/config";

export default defineContentScript({
  matches: ["https://*.telushealth.com/*"],
  allFrames: true,
  main() {
    if (
      document.querySelector(`[name="dataElements(invoiceNum)"`) ||
      document.querySelector(`[name="dataElements(providerSignature)"`)
    ) {
      fillFieldsFromStorage();
      storageConfig.lastProviderName.watch(fillFieldsFromStorage);
      storageConfig.lastLocationName.watch(fillFieldsFromStorage);
      storageConfig.savedProviders.watch(fillFieldsFromStorage);
      storageConfig.savedLocations.watch(fillFieldsFromStorage);
    }
  },
});

async function fillFieldsFromStorage() {
  try {
    const [loadedProviders, loadedLocations, lastProviderId, lastLocationId] =
      await Promise.all([
        storageConfig.savedProviders.getValue(),
        storageConfig.savedLocations.getValue(),
        storageConfig.lastProviderName.getValue(),
        storageConfig.lastLocationName.getValue(),
      ]);

    const activeProvider =
      lastProviderId && isProfileMap(loadedProviders)
        ? loadedProviders[lastProviderId]
        : Object.values(loadedProviders).find((provider) => provider.isDefault);

    const activeLocation =
      lastLocationId && isProfileMap(loadedLocations)
        ? loadedLocations[lastLocationId]
        : Object.values(loadedLocations).find((location) => location.isDefault);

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
        false,
      ],
      ["providerSignature", activeProvider?.providerName],
      [
        "designation",
        activeProvider.designation &&
          `designation_${activeProvider.designation}`,
        false,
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
