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
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Form } from "./ui/form";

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
    return activeProfile?.profileName;
  });
  const [statusMessage, setStatusMessage] = useState("");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: defaultProfile,
  });

  const { handleSubmit, reset, formState } = form;

  const displayLabel = capitalizeFirstLetter(profileType) || profileType;

  function updateFormOnProfileChange() {
    reset(selectedProfile ? profiles[selectedProfile] : defaultProfile);
    setStatusMessage("");
  }
  useEffect(updateFormOnProfileChange, [
    profiles,
    selectedProfile,
    defaultProfile,
    reset,
  ]);

  async function selectProfile(selectedName: string) {
    const newSelectedName = selectedName.trim();
    setSelectedProfileName(newSelectedName);
    try {
      const storedLastProfile =
        profileType === "provider"
          ? storageConfig.lastProviderName
          : storageConfig.lastLocationName;
      if (newSelectedName) {
        await storedLastProfile.setValue(newSelectedName);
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
        await storageConfig.savedProviders.setValue(updatedProfiles);
      } else {
        await storageConfig.savedLocations.setValue(updatedProfiles);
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

  const handleDeleteProfile = () => {
    if (!selectedProfile || !profiles[selectedProfile]) {
      setStatusMessage(`Please select a ${displayLabel} to delete.`);
      return;
    }
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = useCallback(async () => {
    if (!selectedProfile || !profiles[selectedProfile]) return;

    setStatusMessage("Deleting...");
    try {
      const deletedName = profiles[selectedProfile].profileName;
      const { [selectedProfile]: _, ...remainingProfiles } = profiles;
      setProfiles(remainingProfiles);

      if (profileType === "provider") {
        await storageConfig.savedProviders.setValue(remainingProfiles);
      } else {
        await storageConfig.savedLocations.setValue(remainingProfiles);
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
    <Card>
      <Form {...form}>
        <form onSubmit={onSubmit}>
          <CardHeader>
            <CardTitle>{displayLabel} Profiles</CardTitle>
            <CardDescription>
              Manage your {profileType} profiles here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileSelector
              profileType={profileType}
              profiles={profiles}
              selectedProfile={selectedProfile}
              onSelectProfile={handleProfileSelect}
              label={displayLabel}
            />
            {children}
          </CardContent>
          <CardFooter>
            <div>
              <Button type="submit" disabled={formState.isSubmitting}>
                {isCreatingNew
                  ? `Save New ${displayLabel}`
                  : `Update ${displayLabel}`}
              </Button>
              <Button
                variant="destructive"
                type="button"
                onClick={handleDeleteProfile}
                disabled={isCreatingNew || formState.isSubmitting}
              >
                Delete {displayLabel}
              </Button>
            </div>
            {statusMessage && (
              <p className="text-sm text-muted-foreground">{statusMessage}</p>
            )}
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
              This action cannot be undone. This will permanently delete the "
              {selectedProfile && profiles[selectedProfile]?.profileName}"
              profile.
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
