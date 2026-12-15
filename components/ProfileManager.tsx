import type { WxtStorageItem } from "wxt/utils/storage";
import toCapitalize from "@/utils/toCapitalize";
import React, { useState, useEffect } from "react";
import { useForm, FormProvider, type DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Provider, Location } from "@/shared/schemas";
import type { z } from "zod";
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
import { FieldGroup, FieldTitle } from "./ui/field";
import { Button, buttonVariants } from "./ui/button";
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@/components/ui/button-group";
import { Toaster } from "./ui/sonner";
import { toast } from "sonner";
import ProfileSelector from "./ProfileSelector";

type Profile = Provider | Location;

interface ProfileManagerProps<T extends Profile> {
  /** Singular, lower-case noun used in labels and messages, e.g. "provider". */
  profileType: T["type"];
  schema: z.ZodType<T, T>;
  /** Persisted list of saved profiles of this type. */
  profilesStorage: WxtStorageItem<T[], Record<string, unknown>>;
  /** Session-scoped name of the profile last selected in the side panel. */
  lastProfileNameStorage: WxtStorageItem<
    string | undefined,
    Record<string, unknown>
  >;
  initialProfiles: T[];
  initialSelectedProfileName?: string;
  children: React.ReactNode;
}

/**
 * Generic CRUD UI for one kind of profile.
 *
 * Everything that differs between providers and locations is passed in
 * (schema, storage items), so TypeScript only ever sees a single `T` here.
 * The previous version took a `ProviderProps | LocationProps` union and then
 * destructured it, which loses the link between `schema`, `initialProfiles`
 * and the storage item, and caused the "Type 'provider' is not assignable to
 * type 'location'" errors.
 */
export default function ProfileManager<T extends Profile>({
  profileType,
  schema,
  profilesStorage,
  lastProfileNameStorage,
  initialProfiles,
  initialSelectedProfileName,
  children,
}: ProfileManagerProps<T>) {
  const [profiles, setProfiles] = useState<T[]>(initialProfiles);
  const [selectedProfileName, setSelectedProfileName] = useState<
    string | undefined
  >(() => {
    if (
      initialSelectedProfileName &&
      initialProfiles.find((p) => p.profileName === initialSelectedProfileName)
    ) {
      return initialSelectedProfileName;
    }
    return initialProfiles.find((p) => p.isDefault)?.profileName;
  });

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const capitalizedProfileType = toCapitalize(profileType);

  const form = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues: findProfile(profiles, selectedProfileName),
  });

  const { handleSubmit, reset, formState } = form;

  const handleProfileSelect = (newProfileName?: string) => {
    setSelectedProfileName(newProfileName);
    lastProfileNameStorage.setValue(newProfileName);
    reset(findProfile(profiles, newProfileName));
  };

  useEffect(() => {
    const onStorageChange = (newProfiles: T[] | null) => {
      const profilesToSet = newProfiles || [];
      setProfiles(profilesToSet);

      if (
        selectedProfileName &&
        !profilesToSet.find((p) => p.profileName === selectedProfileName)
      ) {
        lastProfileNameStorage.removeValue();
        setSelectedProfileName(undefined);
        reset();
      }
    };

    const unwatch = profilesStorage.watch(onStorageChange);

    return () => unwatch();
  }, [profilesStorage, selectedProfileName, lastProfileNameStorage, reset]);

  // Show what needs fixing as soon as a saved profile is opened (e.g. one
  // imported from an older backup), not only after "Update" is pressed.
  const { trigger } = form;
  useEffect(() => {
    if (selectedProfileName) trigger();
  }, [selectedProfileName, trigger]);

  // Follow a profile chosen elsewhere (e.g. the picker on the portal page).
  useEffect(() => {
    return lastProfileNameStorage.watch((name) => {
      if (!name || name === selectedProfileName) return;
      const profile = findProfile(profiles, name);
      if (!profile) return;
      setSelectedProfileName(name);
      reset(profile);
    });
  }, [lastProfileNameStorage, profiles, selectedProfileName, reset]);

  const handleDeleteProfile = () => {
    if (!selectedProfileName) {
      toast.info(`Please select a ${profileType} to delete.`);
      return;
    }
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedProfileName) return;

    const profileToDelete = profiles.find(
      (p) => p.profileName === selectedProfileName
    );
    if (!profileToDelete) return;

    const remainingProfiles = profiles.filter(
      (p) => p.profileName !== selectedProfileName
    );

    const backupProfile = remainingProfiles.find((p) => p.isDefault);

    try {
      await Promise.all([
        profilesStorage.setValue(remainingProfiles),
        lastProfileNameStorage.removeValue(),
      ]);
      setSelectedProfileName(backupProfile?.profileName);
      setProfiles(remainingProfiles);
      reset(backupProfile);

      toast.success(
        `${capitalizedProfileType} "${selectedProfileName}" deleted successfully`
      );
    } catch (error) {
      console.error(`Error deleting ${capitalizedProfileType}:`, error);
      toast.error(`Failed to delete ${capitalizedProfileType} profile.`);
    } finally {
      setIsDeleteDialogOpen(false);
    }
  };

  const onProfileSubmit = async (newProfile: T) => {
    if (
      selectedProfileName !== newProfile.profileName &&
      profiles.find((p) => p.profileName === newProfile.profileName)
    ) {
      toast.warning(
        `A profile with the name "${newProfile.profileName}" already exists.`
      );
      return;
    }

    // Build a new array of new objects: never mutate objects held in state.
    const updatedProfiles = profiles
      .filter((p) => p.profileName !== selectedProfileName)
      .map((p) => (newProfile.isDefault ? { ...p, isDefault: false } : p))
      .concat(newProfile);

    updatedProfiles.sort((a, b) =>
      a.profileName.localeCompare(b.profileName, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );

    try {
      await Promise.all([
        profilesStorage.setValue(updatedProfiles),
        lastProfileNameStorage.setValue(newProfile.profileName),
      ]);
      setProfiles(updatedProfiles);
      setSelectedProfileName(newProfile.profileName);
      reset(newProfile);

      toast.success(
        `${capitalizedProfileType} "${newProfile.profileName}" saved`
      );
    } catch (error) {
      console.error(`Error saving ${profileType}:`, error);
      toast.error(`Failed to save ${profileType} profile.`);
    }
  };

  return (
    <>
      <FormProvider {...form}>
        <form onSubmit={handleSubmit(onProfileSubmit)}>
          <FieldGroup className="gap-1">
            <FieldTitle className="text-base">
              {capitalizedProfileType + " Profiles"}
            </FieldTitle>

            <ProfileSelector
              profileType={profileType}
              profiles={profiles}
              selectedProfile={selectedProfileName}
              onSelectProfile={handleProfileSelect}
            />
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
          </FieldGroup>
        </form>
      </FormProvider>
      <Toaster position="bottom-center" />
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {`You are about to permanently delete the ${selectedProfileName} profile.`}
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
    </>
  );
}

function findProfile<T extends Profile>(profiles: T[], name?: string) {
  if (!name) return undefined;
  // `DefaultValues<T>` is a deep-partial of T; a full T always satisfies it.
  return profiles.find((p) => p.profileName === name) as
    DefaultValues<T> | undefined;
}
