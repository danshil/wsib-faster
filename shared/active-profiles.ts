import { storageConfig } from "@/shared/storage";

/**
 * The saved profiles and the ones in use: the last chosen (in the side panel
 * or on the page) if it still exists, otherwise the one marked default.
 * Only profiles that pass the schema are used. If the chosen one fails, none
 * is used (never the default instead: that would fill in someone else's
 * details). `needsFixing` holds the labels of the failing ones, per type;
 * `usableProviders` leaves those out.
 */
export async function loadActiveProfiles() {
  // Imported here, not above: setting up Zod takes a while, and the content
  // script runs on many pages that need no profile.
  const { LocationSchema, ProviderSchema } = await import("@/shared/schemas");
  const [providers, locations, lastProviderName, lastLocationName] =
    await Promise.all([
      storageConfig.savedProviders.getValue(),
      storageConfig.savedLocations.getValue(),
      storageConfig.lastProviderName.getValue(),
      storageConfig.lastLocationName.getValue(),
    ]);

  const providerFixes = new Set<string>();
  const locationFixes = new Set<string>();

  const pick = <T extends { profileName: string; isDefault: boolean }>(
    list: T[],
    schema: { safeParse: (value: unknown) => { success: boolean } },
    lastName: string | undefined,
    needsFixing: Set<string>
  ) => {
    const valid = list.filter((p) => {
      if (schema.safeParse(p).success) return true;
      needsFixing.add(p.profileName);
      return false;
    });
    if (lastName && list.some((p) => p.profileName === lastName))
      return valid.find((p) => p.profileName === lastName);
    return valid.find((p) => p.isDefault);
  };

  return {
    providers,
    locations,
    usableProviders: providers.filter(
      (p) => ProviderSchema.safeParse(p).success
    ),
    provider: pick(providers, ProviderSchema, lastProviderName, providerFixes),
    location: pick(locations, LocationSchema, lastLocationName, locationFixes),
    needsFixing: { providers: providerFixes, locations: locationFixes },
  };
}

/** Calls `callback` whenever the saved profiles change. */
export function watchProfiles(callback: () => void) {
  const unwatch = [
    storageConfig.savedProviders.watch(callback),
    storageConfig.savedLocations.watch(callback),
  ];
  return () => unwatch.forEach((stop) => stop());
}
