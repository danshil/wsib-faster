import React, { useState, useEffect, useCallback } from "react";
import { useForm, DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import ProfileSelector from "./ProfileSelector";
import type { Provider, Location, ProfileMap } from "@/assets/types";
import { capitalizeFirstLetter } from "@/utils/string-utils";
import { storageConfig } from "@/assets/config";
import { Button } from "./ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ProviderSchema, LocationSchema } from "@/assets/schemas";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Form } from "./ui/form";

interface ProviderProfileManagerProps {
  profileType: "provider";
  initialProfiles: ProfileMap<Provider>;
  initialSelectedProfileName?: string;
  defaultProfile: DefaultValues<Provider>;
  schema: typeof ProviderSchema;
  children: React.ReactNode;
}

interface LocationProfileManagerProps {
  profileType: "location";
  initialProfiles: ProfileMap<Location>;
  initialSelectedProfileName?: string;
  defaultProfile: DefaultValues<Location>;
  schema: typeof LocationSchema;
  children: React.ReactNode;
}

type ProfileManagerProps =
  | ProviderProfileManagerProps
  | LocationProfileManagerProps;

export default function ProfileManager(props: ProfileManagerProps) {
  const {
    profileType,
    initialProfiles,
    initialSelectedProfileName,
    defaultProfile,
    schema,
    children,
  } = props;

  const [profiles, setProfiles] = useState(initialProfiles);
  const [selectedProfile, setSelectedProfileName] = useState(() => {
    if (
      initialSelectedProfileName &&
      initialProfiles[initialSelectedProfileName]
    ) {
      return initialSelectedProfileName;
    }
    return Object.values(initialProfiles).find((p) => p.isDefault)?.profileName;
  });

  const [statusMessage, setStatusMessage] = useState("");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const capitalizedProfileType = capitalizeFirstLetter(profileType);

  const { profilesStorage, lastProfileNameStorage } = useMemo(() => {
    const isProvider = profileType === "provider";
    return {
      profilesStorage: isProvider
        ? storageConfig.savedProviders
        : storageConfig.savedLocations,
      lastProfileNameStorage: isProvider
        ? storageConfig.lastProviderName
        : storageConfig.lastLocationName,
    };
  }, [profileType]);

  const form = useForm<Provider | Location>({
    resolver: zodResolver(schema),
    defaultValues: defaultProfile,
  });

  const { handleSubmit, reset, formState } = form;

  function updateFormOnProfileChange() {
    reset(selectedProfile ? profiles[selectedProfile] : defaultProfile);
    setStatusMessage("");
  }
  useEffect(updateFormOnProfileChange, [
    selectedProfile,
    profiles,
    defaultProfile,
    reset,
  ]);

  async function selectProfile(
    selectedName?: string,
    newProfileData?: Provider | Location
  ) {
    if (newProfileData) {
      reset(newProfileData);
    }
    setSelectedProfileName(selectedName);
    try {
      if (selectedName) {
        await lastProfileNameStorage.setValue(selectedName);
      } else {
        await lastProfileNameStorage.removeValue();
      }
    } catch (error) {
      console.error(
        `Error storing last used profile for ${profileType}:`,
        error
      );
    }
  }
  const handleProfileSelect = useCallback(selectProfile, [
    lastProfileNameStorage,
    profileType,
    reset,
  ]);

  const handleSaveProfile = async (newProfile: Provider | Location) => {
    if (
      selectedProfile !== newProfile.profileName &&
      profiles[newProfile.profileName]
    ) {
      setStatusMessage(
        `A profile with the name "${newProfile.profileName}" already exists.`
      );
      return;
    }

    setStatusMessage("Saving...");

    const updatedProfiles = { ...profiles };

    if (selectedProfile && selectedProfile !== newProfile.profileName) {
      delete updatedProfiles[selectedProfile];
    }

    if (newProfile.isDefault) {
      for (const profileName in updatedProfiles) {
        updatedProfiles[profileName].isDefault = false;
      }
    }

    updatedProfiles[newProfile.profileName] = newProfile;

    const sortedProfileKeys = Object.keys(updatedProfiles).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
    );

    const sortedProfiles = sortedProfileKeys.reduce(
      (acc, key) => {
        acc[key] = updatedProfiles[key];
        return acc;
      },
      {} as typeof updatedProfiles
    );

    try {
      await profilesStorage.setValue(sortedProfiles as any);
      setProfiles(sortedProfiles);
      handleProfileSelect(newProfile.profileName, newProfile);

      setStatusMessage(
        `${capitalizedProfileType} "${newProfile.profileName}" saved successfully!`
      );
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (error) {
      console.error(`Error saving ${profileType}:`, error);
      setStatusMessage(`Failed to save ${profileType} profile.`);
    }
  };

  const handleDeleteProfile = () => {
    if (!selectedProfile || !profiles[selectedProfile]) {
      setStatusMessage(`Please select a ${profileType} to delete.`);
      return;
    }
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = useCallback(async () => {
    if (!selectedProfile || !profiles[selectedProfile]) return;

    setStatusMessage("Deleting...");

    const deletedName = profiles[selectedProfile].profileName;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { [selectedProfile]: _, ...remainingProfiles } = profiles;

    try {
      await profilesStorage.setValue(remainingProfiles as any);
      setProfiles(remainingProfiles);
      handleProfileSelect();

      setStatusMessage(
        `${capitalizedProfileType} "${deletedName}" deleted successfully!`
      );
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (error) {
      console.error(`Error deleting ${capitalizedProfileType}:`, error);
      setStatusMessage(`Failed to delete ${capitalizedProfileType} profile.`);
    } finally {
      setIsDeleteDialogOpen(false);
    }
  }, [
    selectedProfile,
    profiles,
    profilesStorage,
    capitalizedProfileType,
    handleProfileSelect,
  ]);

  const onSubmit = handleSubmit((data) =>
    handleSaveProfile(data as Provider | Location)
  );

  return (
    <Card>
      <Form {...form}>
        <form onSubmit={onSubmit}>
          <CardHeader>
            <CardTitle className="text-lg">
              {capitalizedProfileType} Profiles
            </CardTitle>
          </CardHeader>
          <CardContent>
            {profileType === "provider" ? (
              <ProfileSelector
                profileType={"provider"}
                profiles={profiles as ProfileMap<Provider>}
                selectedProfile={selectedProfile}
                onSelectProfile={handleProfileSelect}
                label={capitalizedProfileType}
              />
            ) : (
              <ProfileSelector
                profileType="location"
                profiles={profiles as ProfileMap<Location>}
                selectedProfile={selectedProfile}
                onSelectProfile={handleProfileSelect}
                label={capitalizedProfileType}
              />
            )}
            {children}
          </CardContent>
          <CardFooter>
            <div className="grid w-full grid-cols-2 gap-4">
              <Button type="submit" disabled={formState.isSubmitting}>
                {!selectedProfile
                  ? `Save New ${capitalizedProfileType}`
                  : `Update ${capitalizedProfileType}`}
              </Button>
              <Button
                variant="destructive"
                type="button"
                onClick={handleDeleteProfile}
                disabled={!selectedProfile || formState.isSubmitting}
              >
                Delete {capitalizedProfileType}
              </Button>
            </div>
            {statusMessage && <p>{statusMessage}</p>}
          </CardFooter>
        </form>
      </Form>
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {`You are about to permanently delete the ${selectedProfile && profiles[selectedProfile]?.profileName} profile.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>
              Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
