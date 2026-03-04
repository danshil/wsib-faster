import { useState, useEffect } from "react";
import { Provider, Location, LoadState } from "@/assets/types";
import { ProviderSchema, LocationSchema } from "@/assets/schemas";
import { storageConfig } from "@/assets/config";
import { defaultProvider, defaultLocation } from "@/assets/defaultProfiles";
import { Loader, Settings } from "lucide-react";
import { Alert, AlertTitle } from "./ui/alert";
import { ModeToggle } from "./ui/mode-toggle";
import { Button } from "@/components/ui/button";
import { ErrorBoundary } from "react-error-boundary";
import {
  FieldSeparator,
  FieldSet,
  FieldLegend,
  FieldDescription,
} from "./ui/field";
import ProfileManager from "./ProfileManager";
import ProviderFields from "./ProviderFields";
import LocationFields from "./LocationFields";

export default function SelectionPage() {
  const [isLoading, setIsLoading] = useState<LoadState>(LoadState.Loading);

  const [savedProviders, setSavedProviders] = useState<Provider[]>([]);
  const [savedLocations, setSavedLocations] = useState<Location[]>([]);
  const [lastProviderName, setLastProviderName] = useState<string>();
  const [lastLocationName, setLastLocationName] = useState<string>();

  const [error, setError] = useState<unknown>();

  useEffect(() => {
    /**
     * Fetches all initial profile data from storage when the component mounts.
     * This includes saved provider/location profiles and the last used profile names.
     */
    const loadProfiles = async () => {
      try {
        const [
          loadedProviders,
          loadedLocations,
          loadedLastProvider,
          loadedLastLocation,
        ] = await Promise.all([
          storageConfig.savedProviders.getValue(),
          storageConfig.savedLocations.getValue(),
          storageConfig.lastProviderName.getValue(),
          storageConfig.lastLocationName.getValue(),
        ]);

        setSavedProviders(loadedProviders);
        setSavedLocations(loadedLocations);
        setLastProviderName(loadedLastProvider);
        setLastLocationName(loadedLastLocation);
        setIsLoading(LoadState.Loaded);
      } catch (e) {
        setIsLoading(LoadState.Error);
        setError(e);
        console.error("Error loading profiles: ", e);
      }
    };

    loadProfiles();
  }, []);

  if (isLoading === LoadState.Loading) {
    return (
      <div className="grid h-screen place-items-center">
        <div className="w-4/5 max-w-md">
          <Alert>
            <Loader className="h-4 w-4 animate-[spin_3s_linear_infinite]" />
            <AlertTitle className="select-none">Loading Profiles...</AlertTitle>
          </Alert>
        </div>
      </div>
    );
  } else if (isLoading === LoadState.Loaded) {
    return (
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <FieldSet className="mx-auto my-1.5 max-w-lg gap-2 px-1 select-none">
          <FieldLegend className="text-lg">Profile Select</FieldLegend>
          <FieldDescription>
            Manage your provider and location profiles for quick form filling.
          </FieldDescription>
          <ProfileManager
            profileType="provider"
            schema={ProviderSchema}
            initialProfiles={savedProviders}
            initialSelectedProfileName={lastProviderName}
            defaultProfile={defaultProvider}
          >
            <ProviderFields />
          </ProfileManager>

          <FieldSeparator />
          <ProfileManager
            profileType="location"
            schema={LocationSchema}
            initialProfiles={savedLocations}
            initialSelectedProfileName={lastLocationName}
            defaultProfile={defaultLocation}
          >
            <LocationFields />
          </ProfileManager>
        </FieldSet>
        <a
          href="./options.html"
          target="_blank"
          rel="noopener noreferrer"
          className="absolute top-1 right-12"
        >
          <Button variant="outline" size="sm">
            <Settings />
            <span className="sr-only">Settings</span>
          </Button>
        </a>
        <div className="absolute top-1 right-1">
          <ModeToggle />
        </div>
      </ErrorBoundary>
    );
  } else {
    return ErrorFallback({ error });
  }
}
