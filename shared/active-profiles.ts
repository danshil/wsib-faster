import { LocationSchema, ProviderSchema } from "@/shared/schemas";
import { storageConfig } from "@/shared/storage";

/**
 * The saved profiles and the ones in use: the last chosen (in the side panel
 * or on the page) if it still exists, otherwise the one marked default.
 * Only profiles that pass the schema are used; the labels of the others are
 * in `needsFixing` (e.g. imported from an old backup with a too-long name).
 */
export async function loadActiveProfiles() {
  const [providers, locations, lastProviderName, lastLocationName] =
    await Promise.all([
      storageConfig.savedProviders.getValue(),
      storageConfig.savedLocations.getValue(),
      storageConfig.lastProviderName.getValue(),
      storageConfig.lastLocationName.getValue(),
    ]);

  const needsFixing = new Set<string>();
  const usable = <T extends { profileName: string }>(
    list: T[],
    schema: { safeParse: (value: unknown) => { success: boolean } }
  ) =>
    list.filter((p) => {
      if (schema.safeParse(p).success) return true;
      needsFixing.add(p.profileName);
      return false;
    });

  const pick = <T extends { profileName: string; isDefault: boolean }>(
    list: T[],
    lastName: string | undefined
  ) =>
    (lastName && list.find((p) => p.profileName === lastName)) ||
    list.find((p) => p.isDefault);

  return {
    providers,
    locations,
    provider: pick(usable(providers, ProviderSchema), lastProviderName),
    location: pick(usable(locations, LocationSchema), lastLocationName),
    needsFixing,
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
