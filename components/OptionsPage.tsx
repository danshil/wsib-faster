import { useState, useEffect, useCallback } from "react";
import ProfileManager from "./ProfileManager";
import ProviderFields from "./ProviderFields";
import LocationFields from "./LocationFields";
import { ProfileMap, Provider, Location } from "@/assets/types";
import {
  createDefaultProvider,
  createDefaultLocation,
} from "@/assets/defaultProfiles";
import { storageConfig } from "@/assets/config";
import { ModeToggle } from "@/components/ui/mode-toggle";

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
        const [
          loadedProviders,
          loadedLocations,
          lastProviderId,
          lastLocationId,
        ] = await Promise.all([
          storageConfig.savedProviders.getValue(),
          storageConfig.savedLocations.getValue(),
          storageConfig.lastProviderId.getValue(),
          storageConfig.lastLocationId.getValue(),
        ]);

        setSavedProviders(loadedProviders);
        setSavedLocations(loadedLocations);

        const activeProvider =
          loadedProviders[lastProviderId] ||
          Object.values(loadedProviders).find((p) => p.isDefault);
        setInitialProvider(activeProvider);

        const activeLocation =
          loadedLocations[lastLocationId] ||
          Object.values(loadedLocations).find((l) => l.isDefault);
        setInitialLocation(activeLocation);

        activeProvider?.id
          ? await storageConfig.lastProviderId.setValue(activeProvider.id)
          : await storageConfig.lastProviderId.removeValue();

        activeLocation?.id
          ? await storageConfig.lastLocationId.setValue(activeLocation.id)
          : await storageConfig.lastLocationId.removeValue();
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
          setSavedProviders(updatedProfiles as ProfileMap<Provider>);
          await storageConfig.savedProviders.setValue(
            updatedProfiles as ProfileMap<Provider>
          );
        } else {
          setSavedLocations(updatedProfiles as ProfileMap<Location>);
          await storageConfig.savedLocations.setValue(
            updatedProfiles as ProfileMap<Location>
          );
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
    return <div>Loading options...</div>;
  }

  return (
    <>
      <h1 className="scroll-m-20 text-2xl font-semibold tracking-tight">Options</h1>

      <div>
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

        <ModeToggle />
      </div>
    </>
  );
}
