import React, { useState, useEffect, useCallback } from "react";
import { useForm, FormProvider, DefaultValues } from "react-hook-form";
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

interface ProviderProfileManagerProps<T extends Provider> {
  profileType: "provider";
  initialProfiles: ProfileMap<T>;
  initialSelectedProfileName?: string;
  defaultProfile: DefaultValues<T>;
  schema: typeof ProviderSchema;
  children: React.ReactNode;
}

interface LocationProfileManagerProps<T extends Location> {
  profileType: "location";
  initialProfiles: ProfileMap<T>;
  initialSelectedProfileName?: string;
  defaultProfile: DefaultValues<T>;
  schema: typeof LocationSchema;
  children: React.ReactNode;
}

export default function ProfileManager<T extends Provider | Location>({
  profileType,
  initialProfiles,
  initialSelectedProfileName,
  defaultProfile,
  schema,
  children,
}: ProviderProfileManagerProps<T> | LocationProfileManagerProps<T>) {
  const [profiles, setProfiles] = useState(initialProfiles);
  const [selectedProfile, setSelectedProfileName] = useState(() => {
    const activeProfile =
      (initialSelectedProfileName &&
        initialProfiles[initialSelectedProfileName]) ||
      Object.values(initialProfiles).find((p) => p.isDefault);
    return activeProfile?.profileName || "";
  });
  const [statusMessage, setStatusMessage] = useState("");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const methods = useForm({
    resolver: zodResolver(schema),
    defaultValues: defaultProfile,
  });

  const {
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
  } = methods;

  const displayLabel = capitalizeFirstLetter(profileType) || profileType;

  /**
   * Updates the form's content whenever the selected profile changes.
   */
  function updateFormOnProfileChange() {
    reset(profiles[selectedProfile] || defaultProfile);
    setStatusMessage("");
  }
  useEffect(updateFormOnProfileChange, [
    profiles,
    selectedProfile,
    defaultProfile,
    reset,
  ]);

  /**
   * Sets the selected profile and persists the choice to session storage.
   * This function is memoized to prevent re-creation on every render.
   */
  async function selectProfile(selectedName: string) {
    setSelectedProfileName(selectedName);
    try {
      const storedLastProfile =
        profileType === "provider"
          ? storageConfig.lastProviderName
          : storageConfig.lastLocationName;
      if (selectedName) {
        await storedLastProfile.setValue(selectedName);
      } else {
        await storedLastProfile.removeValue();
      }
    } catch (error) {
      console.error(
        `Error setting last used profile for ${profileType}:`,
        error
      );
    }
  }
  const handleProfileSelect = useCallback(selectProfile, [profileType]);

  const isCreatingNew = !selectedProfile;

  /**
   * Handles the form submission to save or update a profile.
   * It checks for duplicate names, handles renames, and persists to storage.
   */
  const handleSaveProfile = async (newProfile: T) => {
    if (
      (isCreatingNew || newProfile.profileName !== selectedProfile) &&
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
      Object.keys(updatedProfiles).forEach((key) => {
        if (key !== newProfile.profileName) {
          updatedProfiles[key] = {
            ...updatedProfiles[key],
            isDefault: false,
          };
        }
      });
    }

    updatedProfiles[newProfile.profileName] = newProfile;

    try {
      if (profileType === "provider") {
        await storageConfig.savedProviders.setValue(
          updatedProfiles as ProfileMap<Provider>
        );
      } else {
        await storageConfig.savedLocations.setValue(
          updatedProfiles as ProfileMap<Location>
        );
      }

      setProfiles(updatedProfiles);
      if (selectedProfile !== newProfile.profileName) {
        handleProfileSelect(newProfile.profileName);
      } else {
        reset(newProfile);
      }

      setStatusMessage(
        `${displayLabel} "${newProfile.profileName}" saved successfully!`
      );

      setTimeout(() => setStatusMessage(""), 3000);
    } catch (error) {
      console.error(`Error saving ${displayLabel}:`, error);
      setStatusMessage(`Failed to save ${displayLabel} profile.`);
    }
  };

  /**
   * Opens the confirmation dialog for deleting a profile.
   */
  const handleDeleteProfile = () => {
    if (!selectedProfile || !profiles[selectedProfile]) {
      setStatusMessage(`Please select a ${displayLabel} to delete.`);
      return;
    }
    setIsDeleteDialogOpen(true);
  };

  /**
   * Deletes the currently selected profile after confirmation.
   * It updates both the component state and the persistent storage.
   */
  const handleConfirmDelete = useCallback(async () => {
    if (!selectedProfile || !profiles[selectedProfile]) return;

    setStatusMessage("Deleting...");
    try {
      const deletedName = profiles[selectedProfile].profileName;
      const { [selectedProfile]: _, ...remainingProfiles } = profiles;
      setProfiles(remainingProfiles);

      if (profileType === "provider") {
        await storageConfig.savedProviders.setValue(
          remainingProfiles as ProfileMap<Provider>
        );
      } else {
        await storageConfig.savedLocations.setValue(
          remainingProfiles as ProfileMap<Location>
        );
      }

      handleProfileSelect("");
      setStatusMessage(
        `${displayLabel} "${deletedName}" deleted successfully!`
      );
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (error) {
      console.error(`Error deleting ${displayLabel}:`, error);
      setStatusMessage(`Failed to delete ${displayLabel} profile.`);
    } finally {
      setIsDeleteDialogOpen(false);
    }
  }, [
    selectedProfile,
    profiles,
    profileType,
    displayLabel,
    handleProfileSelect,
  ]);

  const onSubmit = handleSubmit((data) => handleSaveProfile(data as T));

  return (
    <section>
      <h2 className="scroll-m-20 text-xl font-semibold tracking-tight select-none">
        {displayLabel} Profiles
      </h2>
      <FormProvider {...methods}>
        <form onSubmit={onSubmit}>
          <ProfileSelector
            profileType={profileType}
            profiles={profiles}
            selectedProfile={selectedProfile}
            onSelectProfile={handleProfileSelect}
            label={displayLabel}
          />
          {errors.profileName &&
            typeof errors.profileName.message === "string" && (
              <p>{errors.profileName.message}</p>
            )}
          {children}

          <div className="flex flex-wrap items-center gap-2 md:flex-row">
            <Button type="submit" disabled={isSubmitting}>
              {isCreatingNew
                ? `Save New ${displayLabel}`
                : `Update ${displayLabel}`}
            </Button>
            <Button
              variant="destructive"
              type="button"
              onClick={handleDeleteProfile}
              disabled={isCreatingNew || isSubmitting}
            >
              Delete {displayLabel}
            </Button>
          </div>
        </form>
      </FormProvider>
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the "
              {profiles[selectedProfile]?.profileName}" profile.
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
      {statusMessage && <div>{statusMessage}</div>}
    </section>
  );
}
