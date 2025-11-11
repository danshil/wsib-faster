import { useState, useEffect } from "react";
import ProfileManager from "./ProfileManager";
import ProviderFields from "./ProviderFields";
import LocationFields from "./LocationFields";
import { ProfileMap, Provider, Location, LoadState } from "@/assets/types";
import { ProviderSchema, LocationSchema } from "@/assets/schemas";
import { storageConfig } from "@/assets/config";
import errorCheck from "@/utils/errorCheck";
import { defaultProvider, defaultLocation } from "@/assets/defaultProfiles";
import { Loader, ServerCrash } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { ModeToggle } from "./ui/mode-toggle";
import { ErrorBoundary } from "react-error-boundary";

export default function OptionsPage() {
  const [savedProviders, setSavedProviders] = useState<ProfileMap<Provider>>(
    {}
  );
  const [savedLocations, setSavedLocations] = useState<ProfileMap<Location>>(
    {}
  );
  const [lastProviderName, setLastProviderName] = useState<string>();
  const [lastLocationName, setLastLocationName] = useState<string>();

  const [isLoading, setIsLoading] = useState<LoadState>(LoadState.Loading);
  const [error, setError] = useState<Error>();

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
        const errorToStore = errorCheck(e);
        setError(errorToStore);
        console.error("Error loading profiles: ", errorToStore);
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
        <div className="lh:top-4 lh:right-4 absolute top-2 right-2">
          <ModeToggle />
        </div>
        <Card className="lh:py-4">
          <CardHeader>
            <CardTitle className="lh:text-2xl text-xl select-none">
              Profile Select
            </CardTitle>
            <CardDescription className="lh:text-base select-none">
              Manage your provider and location profiles for quick form filling.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileManager
              profileType="provider"
              schema={ProviderSchema}
              initialProfiles={savedProviders}
              initialSelectedProfileName={lastProviderName}
              defaultProfile={defaultProvider}
            >
              <ProviderFields />
            </ProfileManager>
            <ProfileManager
              profileType="location"
              schema={LocationSchema}
              initialProfiles={savedLocations}
              initialSelectedProfileName={lastLocationName}
              defaultProfile={defaultLocation}
            >
              <LocationFields />
            </ProfileManager>
          </CardContent>
        </Card>
      </ErrorBoundary>
    );
  } else {
    return ErrorFallback({ error });
  }
}

function ErrorFallback({ error }: { error?: Error }) {
  const issueUrl = constructGithubIssueUrl(error);

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="w-4/5 max-w-md">
        <Alert variant="destructive">
          <ServerCrash className="h-4 w-4" />
          <AlertTitle className="select-none">
            Error Loading Profiles
          </AlertTitle>
          <AlertDescription className="select-none">
            <p>An error occurred{error && `: ${error.message}`}</p>
            <p>
              Please let me know about this error by creating a GitHub issue:
              {" 🔗"}
              <a
                href={issueUrl}
                target="_blank"
                title={issueUrl}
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

function constructGithubIssueUrl(error?: Error) {
  const GITHUB_REPO_URL = "https://github.com/danshil/wsib-faster/";
  const issueTitle = `UI Error: Error Loading Profiles`;

  if (!error) {
    return `${GITHUB_REPO_URL}/issues/new?title=${encodeURIComponent(
      issueTitle
    )}&labels=bug`;
  }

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

  return `${GITHUB_REPO_URL}/issues/new?title=${encodeURIComponent(issueTitle)}&body=${encodeURIComponent(issueBody)}&labels=bug`;
}
