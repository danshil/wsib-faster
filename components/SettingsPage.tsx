import "@/assets/style.css";
import React, { useState, useEffect } from "react";
import ProviderProfiles from "./ProviderProfiles";
import LocationProfiles from "./LocationProfiles";
import { Provider, Location } from "@/assets/types";

export default function SettingsPage() {
  // State for saved profiles
  const [savedProviders, setSavedProviders] = useState<
    Record<string, Provider>
  >({});
  const [savedLocations, setSavedLocations] = useState<
    Record<string, Location>
  >({});
  const [isLoading, setIsLoading] = useState(true);

  // Load saved profiles on component mount
  useEffect(() => {
    const loadSavedProfiles = async () => {
      try {
        setIsLoading(true);
        const result = await browser.storage.local.get([
          "savedProviders",
          "savedLocations",
        ]);

        if (result.savedProviders) {
          setSavedProviders(result.savedProviders);
        }

        if (result.savedLocations) {
          setSavedLocations(result.savedLocations);
        }
      } catch (error) {
        console.error("Error loading saved profiles:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSavedProfiles();
  }, []);

  // Update providers in storage and state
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

  // Update locations in storage and state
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
        />

        <LocationProfiles
          savedLocations={savedLocations}
          updateLocations={updateLocations}
        />
      </div>
    </div>
  );
}
