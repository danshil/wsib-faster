import { useState, useEffect, useCallback } from "react";
import ProfileManager from "./ProfileManager";
import ProviderFields from "./ProviderFields";
import LocationFields from "./LocationFields";
import { ProfileMap, Provider, Location } from "@/assets/types";
import {
  createDefaultProvider,
  createDefaultLocation,
} from "@/assets/defaultProfiles";

export default function OptionsPage() {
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
        setInitialProvider(activeProvider);

        if (activeProvider?.id) {
          try {
            await browser.storage.session.set({
              lastProvider: activeProvider.id,
            });
          } catch (e) {
            console.error("Error setting initial session provider:", e);
          }
        } else {
          try {
            await browser.storage.session.remove("lastProvider");
          } catch (e) {
            console.error("Error clearing initial session provider:", e);
          }
        }

        let activeLocation =
          loadedLocations[sessionData.lastLocation] ||
          Object.values(loadedLocations).find((l) => l.isDefault);
        setInitialLocation(activeLocation);

        if (activeLocation?.id) {
          try {
            await browser.storage.session.set({
              lastLocation: activeLocation.id,
            });
          } catch (e) {
            console.error("Error setting initial session location:", e);
          }
        } else {
          try {
            await browser.storage.session.remove("lastLocation");
          } catch (e) {
            console.error("Error clearing initial session location:", e);
          }
        }
      } catch (error) {
        console.error("Error loading profiles:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfiles();
  }, []);

  const handleUpdateProfiles = useCallback(
    async <T extends Provider | Location>(
      updatedProfiles: ProfileMap<T>,
      profileType: "provider" | "location"
    ): Promise<boolean> => {
      try {
        if (profileType === "provider") {
          await browser.storage.local.set({
            ["savedProviders"]: updatedProfiles,
          });
          setSavedProviders(updatedProfiles as ProfileMap<Provider>);
        } else {
          await browser.storage.local.set({
            ["savedLocations"]: updatedProfiles,
          });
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
    return <div className="loading">Loading options...</div>;
  }

  return (
    <div className="options-container h-screen w-full bg-zinc-900 text-white p-4">
      <h1 className="text-2xl font-bold mb-4">Options</h1>

      <div className="options-sections">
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
