import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  useForm,
  FormProvider,
  SubmitHandler,
  DefaultValues,
} from "react-hook-form";
import ProfileSelector from "./ProfileSelector";
import { ProfileMap, Provider, Location } from "@/assets/types";
import { capitalizeFirstLetter } from "@/utils/string-utils";
import { storageConfig } from "@/assets/config";
import { defaultProvider, defaultLocation } from "@/assets/defaultProfiles";
import { Button } from "./ui/button";

interface ProfileManagerProps<T extends Provider | Location> {
  profileType: "provider" | "location";
  initialProfiles: ProfileMap<T>;
  initialSelectedProfileName?: string;
  children: React.ReactNode;
}

export default function ProfileManager<T extends Provider | Location>({
  profileType,
  initialProfiles,
  initialSelectedProfileName,
  children,
}: ProfileManagerProps<T>) {
  const [profiles, setProfiles] = useState<ProfileMap<T>>(initialProfiles);
  const [selectedProfile, setSelectedProfileName] = useState<string>(() => {
    const activeProfile =
      (initialSelectedProfileName &&
        initialProfiles[initialSelectedProfileName]) ||
      Object.values(initialProfiles).find((p) => p.isDefault);
    return activeProfile?.profileName || "";
  });
  const [statusMessage, setStatusMessage] = useState("");

  const defaultProfile = useMemo(
    () =>
      (profileType === "provider"
        ? defaultProvider
        : defaultLocation) as DefaultValues<T>,
    [profileType]
  );
  const methods = useForm<T>({ defaultValues: defaultProfile });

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

  /**
   * Handles the form submission to save or update a profile.
   * It checks for duplicate names, handles renames, and persists to storage.
   */
  const handleSaveProfile: SubmitHandler<T> = async (newProfile) => {
    if (!newProfile.profileName) {
      setStatusMessage("Profile name cannot be empty.");
      return;
    }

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

    try {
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
      setProfiles(updatedProfiles);

      if (profileType === "provider") {
        await storageConfig.savedProviders.setValue(
          updatedProfiles as ProfileMap<Provider>
        );
      } else {
        await storageConfig.savedLocations.setValue(
          updatedProfiles as ProfileMap<Location>
        );
      }

      setStatusMessage(
        `${displayLabel} "${newProfile.profileName}" saved successfully!`
      );

      if (selectedProfile !== newProfile.profileName) {
        handleProfileSelect(newProfile.profileName);
      } else {
        reset(newProfile);
      }
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (error) {
      console.error(`Error saving ${displayLabel}:`, error);
      setStatusMessage(`Failed to save ${displayLabel} profile.`);
    }
  };

  /**
   * Deletes the currently selected profile after a confirmation prompt.
   * It updates both the component state and the persistent storage.
   * This function is memoized to prevent re-creation on every render.
   */
  async function doDeleteProfile() {
    if (!selectedProfile || !profiles[selectedProfile]) {
      setStatusMessage(`Please select a ${displayLabel} to delete.`);
      return;
    }

    if (
      window.confirm(
        `Are you sure you want to delete the ${displayLabel} "${profiles[selectedProfile].profileName}"?`
      )
    ) {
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
      }
    }
  }
  const deleteProfile = useCallback(doDeleteProfile, [
    selectedProfile,
    profiles,
    profileType,
    handleProfileSelect,
  ]);

  const onSubmit = handleSubmit(handleSaveProfile);
  const isCreatingNew = !selectedProfile;

  return (
    <section>
      <h2 className="scroll-m-20 text-xl font-semibold tracking-tight select-none">
        {displayLabel} Profiles
      </h2>
      <FormProvider {...methods}>
        <ProfileSelector
          profiles={Object.values(profiles)}
          selectedProfile={selectedProfile}
          onSelectProfile={handleProfileSelect}
          label={displayLabel}
          profileType={profileType}
        />
        {errors.profileName &&
          typeof errors.profileName.message === "string" && (
            <p>{errors.profileName.message}</p>
          )}

        <form onSubmit={onSubmit}>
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
              onClick={deleteProfile}
              disabled={isCreatingNew || isSubmitting}
            >
              Delete {displayLabel}
            </Button>
          </div>
        </form>
      </FormProvider>
      {statusMessage && <div>{statusMessage}</div>}
    </section>
  );
}
