import React, { useState, useEffect, useCallback } from "react";
import {
  useForm,
  FormProvider,
  SubmitHandler,
  DefaultValues,
} from "react-hook-form";
import ProfileSelector from "./ProfileSelector";
import { BaseProfile } from "@/assets/types";
import { capitalizeFirstLetter } from "@/assets/utils";

interface ProfileManagerProps<T extends BaseProfile> {
  profileType: "provider" | "location";
  savedProfiles: Record<string, T>;
  initialProfile?: T;
  updateProfiles: (
    profiles: Record<string, T>,
    profileType: "provider" | "location"
  ) => Promise<boolean>;
  createDefaultProfile: () => T;
  children: React.ReactNode;
}

export default function ProfileManager<T extends BaseProfile>({
  profileType,
  savedProfiles,
  initialProfile,
  updateProfiles,
  createDefaultProfile,
  children,
}: ProfileManagerProps<T>) {
  const [selectedProfileName, setSelectedProfileName] = useState(
    initialProfile?.profileName || ""
  );
  const [statusMessage, setStatusMessage] = useState("");
  const [originalProfileName, setOriginalProfileName] = useState(
    initialProfile?.profileName || ""
  );

  const methods = useForm<T>({
    defaultValues: (initialProfile ||
      createDefaultProfile()) as DefaultValues<T>,
  });

  const {
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
  } = methods;

  const displayLabel = capitalizeFirstLetter(profileType) || profileType; // Fallback just in case

  useEffect(() => {
    const profileToLoad =
      savedProfiles[selectedProfileName] || createDefaultProfile();
    reset(profileToLoad);
    setOriginalProfileName(profileToLoad.profileName);
    setStatusMessage("");
  }, [selectedProfileName, savedProfiles, reset, createDefaultProfile]);

  const handleProfileSelect = useCallback(
    async (selectedName: string) => {
      setSelectedProfileName(selectedName);
      const sessionKey =
        profileType === "provider" ? "lastProvider" : "lastLocation";
      try {
        if (selectedName) {
          await browser.storage.session.set({ [sessionKey]: selectedName });
        } else {
          await browser.storage.session.remove(sessionKey);
        }
      } catch (error) {
        console.error(
          `Error setting session storage for ${sessionKey}:`,
          error
        );
      }
    },
    [profileType]
  );

  const saveProfile: SubmitHandler<T> = async (data) => {
    const newProfileName = data.profileName;
    if (!newProfileName) {
      setStatusMessage("Profile name cannot be empty.");
      return; // Or rely on RHF validation
    }

    const profileData = { ...data, id: data.id || crypto.randomUUID() };

    setStatusMessage("Saving...");

    try {
      const updatedProfiles = { ...savedProfiles };

      if (originalProfileName && originalProfileName !== newProfileName) {
        if (updatedProfiles[newProfileName]) {
          setStatusMessage(`Profile name "${newProfileName}" already exists.`);
          return;
        }
        delete updatedProfiles[originalProfileName];
      }

      if (profileData.isDefault) {
        Object.keys(updatedProfiles).forEach((key) => {
          if (key !== newProfileName) {
            updatedProfiles[key] = {
              ...updatedProfiles[key],
              isDefault: false,
            };
          }
        });
      }

      updatedProfiles[newProfileName] = profileData;

      const success = await updateProfiles(updatedProfiles, profileType);

      if (success) {
        setStatusMessage(
          `${displayLabel} "${newProfileName}" saved successfully!`
        );
        setSelectedProfileName(newProfileName);
        setOriginalProfileName(newProfileName);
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
    if (!selectedProfileName || !savedProfiles[selectedProfileName]) {
      setStatusMessage(`Please select a ${displayLabel} to delete.`);
      return;
    }

    if (
      window.confirm(
        `Are you sure you want to delete the ${displayLabel} "${selectedProfileName}"?`
      )
    ) {
      setStatusMessage("Deleting...");
      try {
        const { [selectedProfileName]: _, ...remainingProfiles } =
          savedProfiles;

        const success = await updateProfiles(remainingProfiles, profileType);

        if (success) {
          const deletedName = selectedProfileName;
          setSelectedProfileName("");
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
  const isCreatingNew = !selectedProfileName;

  return (
    <section className="settings-section">
      <h2>{displayLabel} Profiles</h2>
      <FormProvider {...methods}>
        <ProfileSelector
          profiles={Object.keys(savedProfiles)}
          selectedProfile={selectedProfileName}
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

        <form onSubmit={onSubmit} className="form-content">
          {children}

          <div className="profile-actions">
            <button type="submit" disabled={isSubmitting}>
              {isCreatingNew
                ? `Save New ${displayLabel}`
                : `Update ${displayLabel}`}
            </button>
            <button
              type="button"
              onClick={deleteProfile}
              disabled={isCreatingNew || isSubmitting}
              className="delete-button"
            >
              Delete {displayLabel}
            </button>
          </div>
        </form>
      </FormProvider>
      {statusMessage && <div className="status-message">{statusMessage}</div>}
    </section>
  );
}
