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

interface ProfileManagerProps<T extends Provider | Location> {
  profileType: "provider" | "location";
  savedProfiles: ProfileMap<T>;
  initialProfile?: DefaultValues<T>;
  updateProfiles: (
    profiles: ProfileMap<T>,
    profileType: ProfileManagerProps<T>["profileType"]
  ) => Promise<boolean>;
  createDefaultProfile: () => DefaultValues<T>;
  children: React.ReactNode;
}

export default function ProfileManager<T extends Provider | Location>({
  profileType,
  savedProfiles,
  initialProfile,
  updateProfiles,
  createDefaultProfile,
  children,
}: ProfileManagerProps<T>) {
  const [selectedProfileId, setSelectedProfileId] = useState(
    initialProfile?.id || ""
  );
  const [statusMessage, setStatusMessage] = useState("");

  const methods = useForm<T>({
    defaultValues: initialProfile || createDefaultProfile(),
  });

  const {
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
  } = methods;

  const displayLabel = capitalizeFirstLetter(profileType) || profileType;

  useEffect(() => {
    const profileToLoad =
      savedProfiles[selectedProfileId] || createDefaultProfile();
    reset(profileToLoad);
    setStatusMessage("");
  }, [selectedProfileId, savedProfiles, reset, createDefaultProfile]);

  const handleProfileSelect = useCallback(
    async (selectedId: string) => {
      setSelectedProfileId(selectedId);
      try {
        if (selectedId) {
          profileType === "provider"
            ? await storageConfig.lastProviderId.setValue(selectedId)
            : await storageConfig.lastLocationId.setValue(selectedId);
        } else {
          profileType === "provider"
            ? await storageConfig.lastProviderId.removeValue()
            : await storageConfig.lastLocationId.removeValue();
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
      const updatedProfiles = { ...savedProfiles };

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

      const success = await updateProfiles(updatedProfiles, profileType);

      if (success) {
        setStatusMessage(
          `${displayLabel} "${profileData.profileName}" saved successfully!`
        );
        handleProfileSelect(profileData.id);
        reset(profileData);
        setTimeout(() => setStatusMessage(""), 3000);
      } else {
        setStatusMessage(`Failed to save ${displayLabel} profile.`);
      }
    } catch (error) {
      console.error(`Error saving ${displayLabel}:`, error);
      setStatusMessage(`Failed to save ${displayLabel} profile.`);
    }
  };

  const deleteProfile = async () => {
    if (!selectedProfileId || !savedProfiles[selectedProfileId]) {
      setStatusMessage(`Please select a ${displayLabel} to delete.`);
      return;
    }

    if (
      window.confirm(
        `Are you sure you want to delete the ${displayLabel} "${selectedProfileId}"?`
      )
    ) {
      setStatusMessage("Deleting...");
      try {
        const { [selectedProfileId]: _, ...remainingProfiles } = savedProfiles;

        const success = await updateProfiles(remainingProfiles, profileType);

        if (success) {
          const deletedName = selectedProfileId;
          setSelectedProfileId("");
          setStatusMessage(
            `${displayLabel} "${deletedName}" deleted successfully!`
          );
          setTimeout(() => setStatusMessage(""), 3000);
        } else {
          setStatusMessage(`Failed to delete ${displayLabel} profile.`);
        }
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
      <h2 className="scroll-m-20 text-xl font-semibold tracking-tight">
        {displayLabel} Profiles
      </h2>
      <FormProvider {...methods}>
        <ProfileSelector
          profiles={Object.values(savedProfiles)}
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
