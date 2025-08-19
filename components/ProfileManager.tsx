import React, { useState, useEffect, useCallback } from "react";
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
import { Button } from "./ui/button";
import {
  createDefaultProvider,
  createDefaultLocation,
} from "@/assets/defaultProfiles";

interface ProfileManagerProps<T extends Provider | Location> {
  profileType: "provider" | "location";
  initialProfiles: ProfileMap<T>;
  children: React.ReactNode;
}

export default function ProfileManager<T extends Provider | Location>({
  profileType,
  initialProfiles,
  children,
}: ProfileManagerProps<T>) {
  const [profiles, setProfiles] = useState<ProfileMap<T>>(initialProfiles);
  const [selectedProfileId, setSelectedProfileId] = useState<string>("");
  const [statusMessage, setStatusMessage] = useState("");

  const methods = useForm<T>({
    defaultValues:
      (profileType === "provider"
        ? createDefaultProvider()
        : createDefaultLocation()) as DefaultValues<T> ,
  });

  const {
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
  } = methods;

  const displayLabel = capitalizeFirstLetter(profileType) || profileType;

  // Effect to initialize profiles and selectedProfileId when initialProfiles changes
  useEffect(() => {
    setProfiles(initialProfiles);
    const lastIdStorage =
      profileType === "provider"
        ? storageConfig.lastProviderId
        : storageConfig.lastLocationId;

    const loadInitialSelection = async () => {
      const lastId = await lastIdStorage.getValue();
      const activeProfile =
        initialProfiles[lastId] ||
        Object.values(initialProfiles).find((p) => p.isDefault);

      if (activeProfile) {
        setSelectedProfileId(activeProfile.id);
        reset(activeProfile);
      } else {
        setSelectedProfileId("");
        reset();
      }
    };
    loadInitialSelection();
  }, [initialProfiles, profileType, reset]);

  // Effect to update form fields when selectedProfileId or profiles change
  useEffect(() => {
    const profileToLoad = profiles[selectedProfileId];
    reset(profileToLoad);
    setStatusMessage("");
  }, [selectedProfileId, profiles, reset]);

  const handleProfileSelect = useCallback(
    async (selectedId: string) => {
      setSelectedProfileId(selectedId);
      try {
        const lastIdStorage =
          profileType === "provider"
            ? storageConfig.lastProviderId
            : storageConfig.lastLocationId;
        if (selectedId) {
          await lastIdStorage.setValue(selectedId);
        } else {
          await lastIdStorage.removeValue();
        }
      } catch (error) {
        console.error(
          `Error setting session storage for ${profileType}:`,
          error
        );
      }
    },
    [profileType]
  );

  const saveProfile: SubmitHandler<T> = async (data) => {
    const profileData = { ...data };

    if (!data.profileName) {
      setStatusMessage("Profile name cannot be empty.");
      return;
    }

    setStatusMessage("Saving...");

    try {
      const updatedProfiles = { ...profiles };

      if (profileData.isDefault) {
        Object.keys(updatedProfiles).forEach((key) => {
          if (key !== data.id) {
            updatedProfiles[key] = {
              ...updatedProfiles[key],
              isDefault: false,
            };
          }
        });
      }

      updatedProfiles[profileData.id] = profileData;
      setProfiles(updatedProfiles); // Update local state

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
        `${displayLabel} "${profileData.profileName}" saved successfully!`
      );
      handleProfileSelect(profileData.id);
      reset(profileData);
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (error) {
      console.error(`Error saving ${displayLabel}:`, error);
      setStatusMessage(`Failed to save ${displayLabel} profile.`);
    }
  };

  const deleteProfile = async () => {
    if (!selectedProfileId || !profiles[selectedProfileId]) {
      setStatusMessage(`Please select a ${displayLabel} to delete.`);
      return;
    }

    if (
      window.confirm(
        `Are you sure you want to delete the ${displayLabel} "${profiles[selectedProfileId].profileName}"?`
      )
    ) {
      setStatusMessage("Deleting...");
      try {
        const { [selectedProfileId]: _, ...remainingProfiles } = profiles;
        setProfiles(remainingProfiles); // Update local state

        if (profileType === "provider") {
          await storageConfig.savedProviders.setValue(
            remainingProfiles as ProfileMap<Provider>
          );
        } else {
          await storageConfig.savedLocations.setValue(
            remainingProfiles as ProfileMap<Location>
          );
        }

        const deletedName = profiles[selectedProfileId].profileName;
        setSelectedProfileId(""); // Clear selection
        setStatusMessage(
          `${displayLabel} "${deletedName}" deleted successfully!`
        );
        setTimeout(() => setStatusMessage(""), 3000);
      } catch (error) {
        console.error(`Error deleting ${displayLabel}:`, error);
        setStatusMessage(`Failed to delete ${displayLabel} profile.`);
      }
    }
  };

  const onSubmit = handleSubmit(saveProfile);
  const isCreatingNew = !selectedProfileId;

  return (
    <section>
      <h2 className="scroll-m-20 text-xl font-semibold tracking-tight select-none">
        {displayLabel} Profiles
      </h2>
      <FormProvider {...methods}>
        <ProfileSelector
          profiles={Object.values(profiles)}
          selectedProfile={selectedProfileId}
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
