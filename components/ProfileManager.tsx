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
    <section className="mb-3 rounded-lg bg-zinc-700 p-0.5">
      <h2 className="text-base underline underline-offset-2">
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
            <p className="error-message error-profile-name">
              {errors.profileName.message}
            </p>
          )}

        <form onSubmit={onSubmit}>
          {children}

          <div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="m-0.5 rounded-md bg-emerald-700 p-0.5 hover:bg-emerald-500 active:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-gray-500"
            >
              {isCreatingNew
                ? `Save New ${displayLabel}`
                : `Update ${displayLabel}`}
            </button>
            <button
              type="button"
              onClick={deleteProfile}
              disabled={isCreatingNew || isSubmitting}
              className="m-0.5 rounded-md bg-amber-800 p-0.5 outline-none hover:bg-amber-600 active:bg-amber-700 disabled:cursor-not-allowed disabled:bg-gray-500"
            >
              Delete {displayLabel}
            </button>
          </div>
        </form>
      </FormProvider>
      {statusMessage && <div>{statusMessage}</div>}
    </section>
  );
}
