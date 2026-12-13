import { storageConfig } from "@/shared/storage";

/**
 * The saved profiles and the ones in use: the last chosen (in the side panel
 * or on the page) if it still exists, otherwise the one marked default.
 */
export async function loadActiveProfiles() {
  const [providers, locations, lastProviderName, lastLocationName] =
    await Promise.all([
      storageConfig.savedProviders.getValue(),
      storageConfig.savedLocations.getValue(),
      storageConfig.lastProviderName.getValue(),
      storageConfig.lastLocationName.getValue(),
    ]);

  const pick = <T extends { profileName: string; isDefault: boolean }>(
    list: T[],
    lastName: string | undefined
  ) =>
    (lastName && list.find((p) => p.profileName === lastName)) ||
    list.find((p) => p.isDefault);

  return {
    providers,
    locations,
    provider: pick(providers, lastProviderName),
    location: pick(locations, lastLocationName),
  };
}

/** Calls `callback` whenever the saved profiles or the chosen ones change. */
export function watchProfiles(callback: () => void) {
  const unwatch = [
    storageConfig.lastProviderName.watch(callback),
    storageConfig.lastLocationName.watch(callback),
    storageConfig.savedProviders.watch(callback),
    storageConfig.savedLocations.watch(callback),
  ];
  return () => unwatch.forEach((stop) => stop());
}
