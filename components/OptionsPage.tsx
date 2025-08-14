import { useState, useEffect } from "react";
import ProfileManager from "./ProfileManager";
import ProviderFields from "./ProviderFields";
import LocationFields from "./LocationFields";
import { ProfileMap, Provider, Location, LoadState } from "@/assets/types";
import {
  createDefaultProvider,
  createDefaultLocation,
} from "@/assets/defaultProfiles";
import { storageConfig } from "@/assets/config";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader, ServerCrash } from "lucide-react";


export default function OptionsPage() {
  const [savedProviders, setSavedProviders] = useState<ProfileMap<Provider>>(
    {}
  );
  const [savedLocations, setSavedLocations] = useState<ProfileMap<Location>>(
    {}
  );
  const [isLoading, setIsLoading] = useState<LoadState>(LoadState.Loading);

  useEffect(() => {
    const loadProfiles = async () => {
      try {
        const [loadedProviders, loadedLocations] = await Promise.all([
          storageConfig.savedProviders.getValue(),
          storageConfig.savedLocations.getValue(),
        ]);

        setSavedProviders(loadedProviders);
        setSavedLocations(loadedLocations);
        setIsLoading(LoadState.Loaded);
      } catch (error) {
        console.error("Error loading profiles:", error);
        setIsLoading(LoadState.Error);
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
      <div className="grid h-screen place-items-center ">
        <div className="w-4/5 max-w-md">
          <h1 className="scroll-m-20 text-2xl font-semibold tracking-tight select-none">
            Options
          </h1>

          <div>
            {/* Provider Profile Manager */}
            <ProfileManager<Provider>
              profileType="provider"
              initialProfiles={savedProviders}
              defaultProfile={createDefaultProvider}
            >
              <ProviderFields />
            </ProfileManager>

            {/* Location Profile Manager */}
            <ProfileManager<Location>
              profileType="location"
              initialProfiles={savedLocations}
              defaultProfile={createDefaultLocation}
            >
              <LocationFields />
            </ProfileManager>

            <ModeToggle />
          </div>
        </div>
      </div>
    );
  } else {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="w-4/5 max-w-md">
          <Alert variant="destructive">
            <ServerCrash className="h-4 w-4" />
            <AlertTitle className="select-none">
              Error Loading Profiles
            </AlertTitle>
            <AlertDescription className="select-none">
              Please let me know you received this error. You can leave a GitHub
              issue at
              <a
                href="https://github.com/danshil/wsib-faster/issues"
                target="_blank"
              >
                https://github.com/danshil/wsib-faster/issues
              </a>
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }
}
