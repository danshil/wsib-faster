import { storage } from "wxt/utils/storage";
import type { Provider, Location } from "@/shared/schemas";
import type { Medication } from "@/shared/medications";
import type { ProfileMap } from "@/shared/types";

export const storageConfig = {
  savedProviders: storage.defineItem<Provider[]>("local:savedProviders", {
    fallback: [],
    version: 3,
    migrations: {
      2: (
        oldProviders: ProfileMap<Omit<Provider, "type">>
      ): ProfileMap<Provider> => {
        return Object.fromEntries(
          Object.entries(oldProviders).map(([key, value]) => [
            key,
            { ...value, type: "provider" },
          ])
        );
      },
      3: (oldProviders: ProfileMap<Provider>): Provider[] => {
        return Object.values(oldProviders).sort((a, b) =>
          a.profileName.localeCompare(b.profileName, undefined, {
            numeric: true,
            sensitivity: "base",
          })
        );
      },
    },
  }),
  savedLocations: storage.defineItem<Location[]>("local:savedLocations", {
    fallback: [],
    version: 3,
    migrations: {
      2: (
        oldLocations: ProfileMap<Omit<Location, "type">>
      ): ProfileMap<Location> => {
        return Object.fromEntries(
          Object.entries(oldLocations).map(([key, value]) => [
            key,
            { ...value, type: "location" },
          ])
        );
      },
      3: (oldProviders: ProfileMap<Location>): Location[] => {
        return Object.values(oldProviders).sort((a, b) =>
          a.profileName.localeCompare(b.profileName, undefined, {
            numeric: true,
            sensitivity: "base",
          })
        );
      },
    },
  }),
  lastProviderName: storage.defineItem<string | undefined>(
    "session:lastProviderName",
    {
      fallback: undefined,
    }
  ),
  lastLocationName: storage.defineItem<string | undefined>(
    "session:lastLocationName",
    {
      fallback: undefined,
    }
  ),
  /** The disclaimer text the user last accepted (see features/disclaimer.ts). */
  legalContent: storage.defineItem<string>("local:legalContent", {
    fallback: "",
  }),
  /** The `GET_WORK_LOCATION` value the user last chose (a location id). */
  lastWorkLocation: storage.defineItem<string | null>(
    "local:lastWorkLocation",
    {
      fallback: null,
    }
  ),
  /** Saved rows of Form 8's medication table (see shared/medications.ts). */
  savedMedications: storage.defineItem<Medication[]>("local:savedMedications", {
    fallback: [],
    version: 1,
  }),
  /**
   * The user's own key for employer address suggestions (see
   * entrypoints/background/places.ts). Never put it in a backup.
   */
  googlePlacesKey: storage.defineItem<string>("local:googlePlacesKey", {
    fallback: "",
  }),
  /**
   * Feature on/off switches by feature id. Missing ids use the feature's own
   * default (see `isEnabled` in features/define.ts), so new features don't
   * need a storage migration.
   */
  settings: storage.defineItem<Record<string, boolean>>("local:settings", {
    fallback: {},
  }),
};
