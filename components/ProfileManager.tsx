import React, { useState, useEffect, useCallback } from "react";
import { useForm, DefaultValues, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Provider, Location, ProfileMap } from "@/assets/types";
import { storageConfig } from "@/assets/config";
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
import { FieldGroup, FieldTitle } from "./ui/field";
import { Button, buttonVariants } from "./ui/button";
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@/components/ui/button-group";

interface ProfileManagerProps<T> {
  initialProfiles: ProfileMap<T>;
  initialSelectedProfileName?: string;
  defaultProfile: DefaultValues<T>;
  children: React.ReactNode;
}

interface ProviderProfileManagerProps extends ProfileManagerProps<Provider> {
  profileType: "provider";
  schema: typeof ProviderSchema;
}

interface LocationProfileManagerProps extends ProfileManagerProps<Location> {
  profileType: "location";
  schema: typeof LocationSchema;
}

export default function ProfileManager(
  props: LocationProfileManagerProps
): React.ReactElement;
export default function ProfileManager(
  props: ProviderProfileManagerProps
): React.ReactElement;
export default function ProfileManager(
  props: ProviderProfileManagerProps | LocationProfileManagerProps
) {
  const {
    profileType,
    initialProfiles,
    initialSelectedProfileName,
    defaultProfile,
    schema,
    children,
  } = props;

  const [profiles, setProfiles] = useState(initialProfiles);
  const [selectedProfileName, setSelectedProfileName] = useState<
    string | undefined
  >(() => {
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

  const capitalizedProfileType = toCapitlize(profileType);

  const profilesStorage: WxtStorageItem<
    ProfileMap<Provider | Location>,
    Record<string, unknown>
  > = profileType === "provider"
    ? storageConfig.savedProviders
    : storageConfig.savedLocations;
  const lastProfileNameStorage =
    profileType === "provider"
      ? storageConfig.lastProviderName
      : storageConfig.lastLocationName;

  const form = useForm<Provider | Location>({
    resolver: zodResolver(schema),
    defaultValues: defaultProfile,
  });

  const { handleSubmit, reset, formState } = form;

  function updateFormOnProfileChange() {
    reset(selectedProfileName ? profiles[selectedProfileName] : defaultProfile);
  }
  useEffect(updateFormOnProfileChange, [
    selectedProfileName,
    profiles,
    defaultProfile,
    reset,
  ]);

  const selectProfile = async (selectedName?: string) => {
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
  };

  useEffect(() => {
    const handleStorageChange = (
      newProfiles: ProfileMap<Provider | Location>
    ) => {
      const profilesToSet = newProfiles || {};
      setProfiles(profilesToSet as typeof profiles);

      if (selectedProfileName && !profilesToSet[selectedProfileName]) {
        selectProfile(undefined);
      }
    };

    const unwatch = profilesStorage.watch(handleStorageChange);

    return () => unwatch();
  }, [profilesStorage, selectedProfileName, selectProfile]);

  const handleProfileSelect = useCallback(selectProfile, [
    profileType,
    lastProfileNameStorage,
  ]);

  const handleSaveProfile = async (newProfile: Provider | Location) => {
    if (
      selectedProfileName !== newProfile.profileName &&
      profiles[newProfile.profileName]
    ) {
      setStatusMessage(
        `A profile with the name "${newProfile.profileName}" already exists.`
      );
      return;
    }

    setStatusMessage("Saving...");

    const updatedProfiles = { ...profiles };

    if (selectedProfileName && selectedProfileName !== newProfile.profileName) {
      delete updatedProfiles[selectedProfileName];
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
      await profilesStorage.setValue(sortedProfiles);
      setStatusMessage(
        `${capitalizedProfileType} "${newProfile.profileName}" saved successfully!`
      );
    } catch (error) {
      console.error(`Error saving ${profileType}:`, error);
      setStatusMessage(`Failed to save ${profileType} profile.`);
    } finally {
      setProfiles(sortedProfiles);
      handleProfileSelect(newProfile.profileName);
      setTimeout(() => setStatusMessage(""), 3000);
    }
  };

  const handleDeleteProfile = () => {
    if (!selectedProfileName || !profiles[selectedProfileName]) {
      setStatusMessage(`Please select a ${profileType} to delete.`);
      return;
    }
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = useCallback(async () => {
    if (!selectedProfileName || !profiles[selectedProfileName]) return;

    setStatusMessage("Deleting...");

    const deletedName = profiles[selectedProfileName].profileName;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { [selectedProfileName]: _, ...remainingProfiles } = profiles;

    try {
      await profilesStorage.setValue(remainingProfiles);
      setStatusMessage(
        `${capitalizedProfileType} "${deletedName}" deleted successfully!`
      );
    } catch (error) {
      console.error(`Error deleting ${capitalizedProfileType}:`, error);
      setStatusMessage(`Failed to delete ${capitalizedProfileType} profile.`);
    } finally {
      setProfiles(remainingProfiles);
      handleProfileSelect();
      setTimeout(() => setStatusMessage(""), 3000);
      setIsDeleteDialogOpen(false);
    }
  }, [
    selectedProfileName,
    profiles,
    profilesStorage,
    capitalizedProfileType,
    handleProfileSelect,
  ]);

  const onSubmit = handleSubmit((data) => handleSaveProfile(data));

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit}>
        <FieldGroup className="gap-1">
          <FieldTitle className="text-base">
            {capitalizedProfileType + " Profiles"}
          </FieldTitle>

          {profileType === "provider" ? (
            <ProfileSelector
              profileType={"provider"}
              profiles={profiles as ProfileMap<Provider>}
              selectedProfile={selectedProfileName}
              onSelectProfile={handleProfileSelect}
            />
          ) : (
            <ProfileSelector
              profileType="location"
              profiles={profiles as ProfileMap<Location>}
              selectedProfile={selectedProfileName}
              onSelectProfile={handleProfileSelect}
            />
          )}
          {children}
          <ButtonGroup className="mx-auto w-full max-w-md">
            <Button
              type="submit"
              disabled={formState.isSubmitting}
              className="grow"
            >
              {!selectedProfileName
                ? `Save New ${capitalizedProfileType}`
                : `Update ${capitalizedProfileType}`}
            </Button>
            <ButtonGroupSeparator />
            <Button
              type="button"
              onClick={() => reset()}
              className={buttonVariants({ variant: "secondary" })}
              disabled={formState.isSubmitting}
            >
              Reset {capitalizedProfileType}
            </Button>
            <ButtonGroupSeparator />
            <Button
              variant="destructive"
              type="button"
              onClick={handleDeleteProfile}
              disabled={!selectedProfileName || formState.isSubmitting}
            >
              Delete {capitalizedProfileType}
            </Button>
          </ButtonGroup>
          {statusMessage && <p>{statusMessage}</p>}
        </FieldGroup>
      </form>
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {`You are about to permanently delete the ${selectedProfileName && profiles[selectedProfileName]?.profileName} profile.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className={buttonVariants({ variant: "destructive" })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </FormProvider>
  );
}
