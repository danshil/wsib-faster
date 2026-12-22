import type { WxtStorageItem } from "wxt/utils/storage";
import toCapitalize from "@/utils/toCapitalize";
import React, { useState, useEffect, useEffectEvent } from "react";
import { useForm, FormProvider, type DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Provider, Location } from "@/shared/schemas";
import type { ZodMiniType } from "zod/mini";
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
import { toast } from "sonner";
import ProfileSelector from "./ProfileSelector";
import DiscardDialog from "./DiscardDialog";
import { useFollowSaved } from "@/hooks/useFollowSaved";
import { storeProfile } from "@/shared/profiles";
import { announceToTab } from "@/shared/profile-choice";

type Profile = Provider | Location;

interface ProfileManagerProps<T extends Profile> {
  /** Singular, lower-case noun used in labels and messages, e.g. "provider". */
  profileType: T["type"];
  schema: ZodMiniType<T, T>;
  /** Persisted list of saved profiles of this type. */
  profilesStorage: WxtStorageItem<T[], Record<string, unknown>>;
  /** Session-scoped name of the profile last selected in the side panel. */
  lastProfileNameStorage: WxtStorageItem<
    string | undefined,
    Record<string, unknown>
  >;
  initialProfiles: T[];
  initialSelectedProfileName?: string;
  /** Starting values for "Create New" (it must carry `type`). */
  emptyProfile: T;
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
  emptyProfile,
  children,
}: ProfileManagerProps<T>) {
  const blank = emptyProfile as DefaultValues<T>;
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
    defaultValues: findProfile(profiles, selectedProfileName) ?? blank,
  });

  const { handleSubmit, reset, formState } = form;
  const { isDirty } = formState;

  /** The profile to open once the user agrees to discard typed changes. */
  const [next, setNext] = useState<{ name?: string }>();

  const { tracked, track } = useFollowSaved(
    form,
    profilesStorage,
    profiles.find((p) => p.profileName === selectedProfileName),
    async (before, list) => {
      const known = profiles;
      const name = await lastProfileNameStorage.getValue();
      const chosen = list.find((p) => p.profileName === name);
      // A rename also moves the choice to the new label (see storeProfile).
      const renamed =
        chosen && !known.some((p) => p.profileName === chosen.profileName);
      toast.info(
        renamed
          ? `“${before.profileName}” is now “${chosen.profileName}”.`
          : `“${before.profileName}” was renamed or deleted.`
      );
      if (!chosen) lastProfileNameStorage.removeValue();
      show(chosen);
    }
  );

  /** Shows a saved profile, or a blank new one. */
  function show(profile: T | undefined) {
    track(profile);
    setSelectedProfileName(profile?.profileName);
    reset((profile as DefaultValues<T> | undefined) ?? blank);
  }

  /** The profile the forms used when "Create New" was opened. */
  const [chosenBefore, setChosenBefore] = useState<string>();

  const openProfile = async (name?: string) => {
    show(profiles.find((p) => p.profileName === name));
    if (!name) {
      // Nothing to put on a form yet: keep the choice until it is saved.
      setChosenBefore((await lastProfileNameStorage.getValue()) ?? undefined);
      return;
    }
    await lastProfileNameStorage.setValue(name);
    await announceToTab(profileType);
  };

  const handleProfileSelect = (name?: string) =>
    isDirty ? setNext({ name }) : openProfile(name);

  useEffect(
    () => profilesStorage.watch((list) => setProfiles(list ?? [])),
    [profilesStorage]
  );

  // Show what needs fixing as soon as a saved profile is opened (e.g. one
  // imported from an older backup), not only after "Update" is pressed.
  const { trigger } = form;
  useEffect(() => {
    if (selectedProfileName) trigger();
  }, [selectedProfileName, trigger]);

  // Follow a profile picked on the portal page, unless the user is part-way
  // through changing one here: then only the form changes.
  const onPicked = useEffectEvent((name: string | undefined | null) => {
    if (!name || name === tracked()?.profileName) return;
    const profile = profiles.find((p) => p.profileName === name);
    if (!profile) return;
    if (!isDirty) return show(profile);
    toast.info(`The form now uses “${name}”.`, {
      description: "Your unsaved changes here are kept.",
    });
  });
  useEffect(
    () => lastProfileNameStorage.watch((name) => onPicked(name)),
    [lastProfileNameStorage]
  );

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
      const wasChosen =
        (await lastProfileNameStorage.getValue()) === selectedProfileName;
      show(backupProfile);
      await profilesStorage.setValue(remainingProfiles);
      if (wasChosen) await lastProfileNameStorage.removeValue();

      toast.success(
        `${capitalizedProfileType} “${selectedProfileName}” deleted.`
      );
    } catch (error) {
      console.error(`Error deleting ${capitalizedProfileType}:`, error);
      toast.error(`Failed to delete ${capitalizedProfileType} profile.`);
    } finally {
      setIsDeleteDialogOpen(false);
    }
  };

  const onProfileSubmit = async (newProfile: T) => {
    const before = track(newProfile);
    try {
      const { error } = await storeProfile(
        { profiles: profilesStorage, lastName: lastProfileNameStorage },
        selectedProfileName,
        newProfile
      );
      if (error) {
        track(before);
        toast.warning(error);
        return;
      }
      // Use it for the form, unless another one was picked there meanwhile.
      const chosen = await lastProfileNameStorage.getValue();
      if (!chosen || (!selectedProfileName && chosen === chosenBefore))
        await lastProfileNameStorage.setValue(newProfile.profileName);
      show(newProfile);
      if ((await lastProfileNameStorage.getValue()) === newProfile.profileName)
        await announceToTab(profileType);

      toast.success(
        `${capitalizedProfileType} “${newProfile.profileName}” saved.`
      );
    } catch (error) {
      track(before);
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
      <DiscardDialog
        open={next !== undefined}
        title={
          selectedProfileName
            ? `Discard your changes to “${selectedProfileName}”?`
            : undefined
        }
        onKeep={() => setNext(undefined)}
        onDiscard={() => {
          openProfile(next?.name);
          setNext(undefined);
        }}
      />
    </>
  );
}

function findProfile<T extends Profile>(profiles: T[], name?: string) {
  if (!name) return undefined;
  // `DefaultValues<T>` is a deep-partial of T; a full T always satisfies it.
  return profiles.find((p) => p.profileName === name) as
    DefaultValues<T> | undefined;
}
