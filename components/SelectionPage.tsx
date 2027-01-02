import ErrorFallback from "@/components/ErrorFallback";
import { useState, useEffect } from "react";
import { LoadState } from "@/shared/types";
import {
  type Provider,
  type Location,
  ProviderSchema,
  LocationSchema,
} from "@/shared/schemas";
import { storageConfig } from "@/shared/storage";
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
import EpicHelpLink from "./EpicHelpLink";
import FeedbackLink from "./FeedbackLink";
import { Toaster } from "./ui/sonner";
import { emptyLocation, emptyProvider } from "@/shared/profiles";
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
        {/* Mirrors the portal chrome: TELUS purple header, WSIB green rule. */}
        <header className="sticky top-0 z-10 flex items-center gap-2 border-b-4 border-(--brand-wsib-green) bg-(--brand-purple) px-3 py-2 text-white">
          <h1 className="grow text-base font-medium tracking-wide">
            WSIB Faster
          </h1>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-white hover:bg-white/15 hover:text-white"
          >
            <a href="./options.html" target="_blank" rel="noopener noreferrer">
              <Settings />
              <span className="sr-only">Settings</span>
            </a>
          </Button>
          <ModeToggle />
        </header>
        <FieldSet className="mx-auto mt-3 mb-1.5 max-w-lg gap-2 px-2 select-none">
          <FieldLegend className="sr-only">Profile Select</FieldLegend>
          <FieldDescription>
            Manage your provider and location profiles for quick form filling.
          </FieldDescription>
          <ProfileManager
            profileType="provider"
            schema={ProviderSchema}
            profilesStorage={storageConfig.savedProviders}
            lastProfileNameStorage={storageConfig.lastProviderName}
            initialProfiles={savedProviders}
            initialSelectedProfileName={lastProviderName}
            emptyProfile={emptyProvider}
          >
            <ProviderFields />
          </ProfileManager>

          <FieldSeparator />
          <ProfileManager
            profileType="location"
            schema={LocationSchema}
            profilesStorage={storageConfig.savedLocations}
            lastProfileNameStorage={storageConfig.lastLocationName}
            initialProfiles={savedLocations}
            initialSelectedProfileName={lastLocationName}
            emptyProfile={emptyLocation}
          >
            <LocationFields />
          </ProfileManager>
        </FieldSet>
        <footer className="mx-auto grid max-w-lg gap-2 px-2 pt-3 pb-4">
          <EpicHelpLink />
          <FeedbackLink />
        </footer>
        {/* One container for both profile managers' messages. */}
        <Toaster position="bottom-center" />
      </ErrorBoundary>
    );
  } else {
    return ErrorFallback({ error });
  }
}
