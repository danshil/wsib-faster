import { useState, useEffect } from "react";
import ProviderProfiles from "./ProviderProfiles";
import LocationProfiles from "./LocationProfiles";
import { Provider, Location } from "@/assets/types";

export default function SettingsPage() {
  const [savedProviders, setSavedProviders] = useState<
    Record<string, Provider>
  >({});
  const [savedLocations, setSavedLocations] = useState<
    Record<string, Location>
  >({});
  const [isLoading, setIsLoading] = useState(true);

  const [defaultProvider, setDefaultProvider] = useState<
    Provider | undefined
  >();
  const [defaultLocation, setDefaultLocation] = useState<
    Location | undefined
  >();

  useEffect(() => {
    const loadSavedProfiles = async () => {
      try {
        setIsLoading(true);
        const result = await browser.storage.local.get([
          "savedProviders",
          "savedLocations",
        ]);

        if (result.savedProviders) {
          const savedProviders = result.savedProviders as Record<
            string,
            Provider
          >;
          setSavedProviders(savedProviders);
          setDefaultProvider(
            Object.values(savedProviders).find(
              (provider) => provider.isDefault === true,
            ) ?? undefined,
          );
        }

        if (result.savedLocations) {
          const savedLocations = result.savedLocations as Record<
            string,
            Location
          >;
          setSavedLocations(savedLocations);
          setDefaultLocation(
            Object.values(savedLocations).find(
              (location) => location.isDefault === true,
            ) ?? undefined,
          );
        }
      } catch (error) {
        console.error("Error loading saved profiles:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSavedProfiles();
  }, []);

  const updateProviders = async (
    updatedProviders: Record<string, Provider>,
  ) => {
    try {
      await browser.storage.local.set({ savedProviders: updatedProviders });
      setSavedProviders(updatedProviders);
      return true;
    } catch (error) {
      console.error("Error updating providers:", error);
      return false;
    }
  };

  const updateLocations = async (
    updatedLocations: Record<string, Location>,
  ) => {
    try {
      await browser.storage.local.set({ savedLocations: updatedLocations });
      setSavedLocations(updatedLocations);
      return true;
    } catch (error) {
      console.error("Error updating locations:", error);
      return false;
    }
  };

  if (isLoading) {
    return <div className="loading">Loading settings...</div>;
  }

  return (
    <div className="settings-container">
      <h1>Settings</h1>

      <div className="settings-sections">
        <ProviderProfiles
          savedProviders={savedProviders}
          updateProviders={updateProviders}
          defaultProvider={defaultProvider}
        />

        <LocationProfiles
          savedLocations={savedLocations}
          updateLocations={updateLocations}
          defaultLocation={defaultLocation}
        />
      </div>
    </div>
  );
}
