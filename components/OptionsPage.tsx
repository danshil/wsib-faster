import { useState, useEffect } from "react";
import ProfileManager from "./ProfileManager";
import ProviderFields from "./ProviderFields";
import LocationFields from "./LocationFields";
import { ProfileMap, Provider, Location, LoadState } from "@/assets/types";
import { storageConfig } from "@/assets/config";
import { ProviderSchema, LocationSchema } from "@/assets/schemas";
import { defaultProvider, defaultLocation } from "@/assets/defaultProfiles";
import { ModeToggle } from "./ui/mode-toggle";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Loader, ServerCrash } from "lucide-react";

export default function OptionsPage() {
  const [savedProviders, setSavedProviders] = useState<ProfileMap<Provider>>(
    {}
  );
  const [savedLocations, setSavedLocations] = useState<ProfileMap<Location>>(
    {}
  );
  const [lastProviderName, setLastProviderName] = useState<
    string | undefined
  >();
  const [lastLocationName, setLastLocationName] = useState<
    string | undefined
  >();

  const [isLoading, setIsLoading] = useState<LoadState>(LoadState.Loading);
  const [error, setError] = useState<Error | null>(null);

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
      let errorToStore: Error;
      if (e instanceof Error) {
        errorToStore = e;
      } else {
        try {
          errorToStore = new Error(JSON.stringify(e, null, 2));
        } catch {
          errorToStore = new Error(String(e));
        }
      }
      setError(errorToStore);
      setIsLoading(LoadState.Error);
      console.error("Error loading profiles:", errorToStore);
    }
  };

  useEffect(() => {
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
        <div className="w-9/10 max-w-md">
          <h1 className="scroll-m-20 text-2xl font-semibold tracking-tight select-none">
            Options
          </h1>

          <div>
            <ProfileManager<Provider>
              profileType="provider"
              schema={ProviderSchema}
              initialProfiles={savedProviders}
              initialSelectedProfileName={lastProviderName}
              defaultProfile={defaultProvider}
            >
              <ProviderFields />
            </ProfileManager>

            <ProfileManager<Location>
              profileType="location"
              schema={LocationSchema}
              initialProfiles={savedLocations}
              initialSelectedProfileName={lastLocationName}
              defaultProfile={defaultLocation}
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
              <p className="mb-2">
                An error occurred{error && ` ${error.message}`}
              </p>
              <p>
                Please let me know about this error by creating a GitHub issue:{" "}
                <a
                  href={
                    error
                      ? constructGithubIssueUrl(error)
                      : "https://github.com/danshil/wsib-faster"
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-destructive-foreground underline"
                >
                  Create GitHub Issue
                </a>
              </p>
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }
}

function constructGithubIssueUrl(error: Error) {
  const GITHUB_REPO_URL = "https://github.com/danshil/wsib-faster";
  const issueTitle = `UI Error: Error Loading Profiles`;
  const issueBody = `
Hello, I encountered an error on the options page.

**Error Details:**
\`\`\`
${error?.message ?? "No message available."}
\`\`\`

**Stack Trace:**
\`\`\`
${error?.stack ?? "No stack trace available."}
\`\`\`
    `.trim();

  return `${GITHUB_REPO_URL}/issues/new?title=${encodeURIComponent(
    issueTitle
  )}&body=${encodeURIComponent(issueBody)}`;
}