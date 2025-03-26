import { useState, useEffect, useCallback } from "react";
import ProfileManager from "./ProfileManager";
import ProviderFields from "./ProviderFields";
import LocationFields from "./LocationFields";
import { Provider, Location } from "@/assets/types";
import {
  createDefaultProvider,
  createDefaultLocation,
} from "@/assets/defaultProfiles";

type ProfileMap<T> = Record<string, T>;

export default function SettingsPage() {
  const [savedProviders, setSavedProviders] = useState<ProfileMap<Provider>>(
    {}
  );
  const [savedLocations, setSavedLocations] = useState<ProfileMap<Location>>(
    {}
  );
  const [isLoading, setIsLoading] = useState(true);
  const [initialProvider, setInitialProvider] = useState<
    Provider | undefined
  >();
  const [initialLocation, setInitialLocation] = useState<
    Location | undefined
  >();

  useEffect(() => {
    const loadProfiles = async () => {
      setIsLoading(true);
      try {
        const localData = await browser.storage.local.get([
          "savedProviders",
          "savedLocations",
        ]);
        const sessionData = await browser.storage.session.get([
          "lastProvider",
          "lastLocation",
        ]);

        const loadedProviders: ProfileMap<Provider> =
          localData.savedProviders || {};
        const loadedLocations: ProfileMap<Location> =
          localData.savedLocations || {};

        setSavedProviders(loadedProviders);
        setSavedLocations(loadedLocations);

        let activeProvider =
          loadedProviders[sessionData.lastProvider] ||
          Object.values(loadedProviders).find((p) => p.isDefault);
        if (!activeProvider && Object.keys(loadedProviders).length === 0) {
          activeProvider = createDefaultProvider();
        }
        setInitialProvider(activeProvider);

        let activeLocation =
          loadedLocations[sessionData.lastLocation] ||
          Object.values(loadedLocations).find((l) => l.isDefault);
        if (!activeLocation && Object.keys(loadedLocations).length === 0) {
          activeLocation = createDefaultLocation();
        }
        setInitialLocation(activeLocation);
      } catch (error) {
        console.error("Error loading profiles:", error);
        setInitialProvider(createDefaultProvider());
        setInitialLocation(createDefaultLocation());
      } finally {
        setIsLoading(false);
      }
    };

    loadProfiles();
  }, []);

  const handleUpdateProfiles = useCallback(
    async <T extends Provider | Location>(
      updatedProfiles: Record<string, T>,
      profileType: "provider" | "location"
    ): Promise<boolean> => {
      try {
        const storageKey =
          profileType === "provider" ? "savedProviders" : "savedLocations";
        await browser.storage.local.set({ [storageKey]: updatedProfiles });

        if (profileType === "provider") {
          setSavedProviders(updatedProfiles as ProfileMap<Provider>);
        } else {
          setSavedLocations(updatedProfiles as ProfileMap<Location>);
        }
        return true;
      } catch (error) {
        console.error(`Error updating ${profileType} profiles:`, error);
        return false;
      }
    },
    []
  );

  if (isLoading) {
    return <div className="loading">Loading settings...</div>;
  }

  return (
    <div className="settings-container">
      <h1>Settings</h1>

      <div className="settings-sections">
        {/* Provider Profile Manager */}
        <ProfileManager<Provider>
          profileType="provider"
          savedProfiles={savedProviders}
          initialProfile={initialProvider}
          updateProfiles={handleUpdateProfiles}
          createDefaultProfile={createDefaultProvider}
        >
          <ProviderFields />
        </ProfileManager>

        {/* Location Profile Manager */}
        <ProfileManager<Location>
          profileType="location"
          savedProfiles={savedLocations}
          initialProfile={initialLocation}
          updateProfiles={handleUpdateProfiles}
          createDefaultProfile={createDefaultLocation}
        >
          <LocationFields />
        </ProfileManager>
      </div>
    </div>
  );
}
