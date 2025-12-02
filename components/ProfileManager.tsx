import React, { useState, useEffect } from "react";
import { useForm, DefaultValues, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Provider, Location } from "@/assets/types";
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
import { Toaster } from "./ui/sonner";
import { toast } from "sonner";
import ProfileSelector from "./ProfileSelector";

interface ProfileManagerProps<T> {
  initialProfiles: T[];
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
      initialProfiles.find((p) => p.profileName === initialSelectedProfileName)
    ) {
      return initialSelectedProfileName;
    }
    return initialProfiles.find((p) => p.isDefault)?.profileName;
  });

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const capitalizedProfileType = toCapitalize(profileType);

  const profilesStorage =
    profileType === "provider"
      ? storageConfig.savedProviders
      : storageConfig.savedLocations;
  const lastProfileNameStorage =
    profileType === "provider"
      ? storageConfig.lastProviderName
      : storageConfig.lastLocationName;

  const form = useForm<(typeof initialProfiles)[number]>({
    resolver: zodResolver(schema),
    defaultValues: defaultProfile,
  });

  const { handleSubmit, reset, formState } = form;

  const handleProfileSelect = (newProfileName?: string) => {
    setSelectedProfileName(newProfileName || "__new__");
    reset(
      newProfileName
        ? profiles.find((p) => p.profileName === newProfileName)
        : defaultProfile
    );
  };

  useEffect(() => {
    const onStorageChange = (newProfiles: typeof initialProfiles) => {
      const profilesToSet = newProfiles || [];
      setProfiles(profilesToSet);

      if (
        selectedProfileName &&
        !profilesToSet.find((p) => p.profileName === selectedProfileName)
      ) {
        lastProfileNameStorage.removeValue();
      }
    };

    const unwatch = profilesStorage.watch(onStorageChange);

    return () => unwatch();
  }, [profilesStorage, selectedProfileName]);

  // const handleSaveProfile = async (
  //   newProfile: (typeof initialProfiles)[number]
  // ) => {
  //   if (
  //     selectedProfileName !== newProfile.profileName &&
  //     profiles.find((p) => p.profileName === newProfile.profileName)
  //   ) {
  //     toast.warning(
  //       `A profile with the name "${newProfile.profileName}" already exists.`
  //     );
  //     return;
  //   }

  //   if (newProfile.profileName === "__new__") {
  //     toast.warning(
  //       <>
  //         For programming reasons,{" "}
  //         <code className="bg-muted relative rounded px-[0.3rem] py-[0.2rem] font-mono text-sm font-semibold">
  //           __new__
  //         </code>{" "}
  //         is a reserved profile name. Choose another name.
  //       </>
  //     );
  //     return;
  //   }

  //   const updatedProfiles = selectedProfileName
  //     ? profiles.filter((p) => p.profileName !== selectedProfileName)
  //     : [...profiles];

  //   if (newProfile.isDefault) {
  //     updatedProfiles.forEach((p) => (p.isDefault = false));
  //   }

  //   updatedProfiles.push(newProfile);

  //   updatedProfiles.sort((a, b) =>
  //     a.profileName.localeCompare(b.profileName, undefined, {
  //       numeric: true,
  //       sensitivity: "base",
  //     })
  //   );

  //   console.log(updatedProfiles, newProfile.profileName, newProfile);

  //   console.log(profiles, selectedProfileName);

  //   setProfiles(updatedProfiles);
  //   setSelectedProfileName(newProfile.profileName);
  //   reset(newProfile);

  //   console.log(profiles, selectedProfileName);

  //   try {
  //     await Promise.all([
  //       profilesStorage.setValue(updatedProfiles),
  //       lastProfileNameStorage.setValue(newProfile.profileName),
  //     ]);
  //     toast.success(
  //       `${capitalizedProfileType} "${newProfile.profileName}" saved`
  //     );
  //   } catch (error) {
  //     console.error(`Error saving ${profileType}:`, error);
  //     toast.error(`Failed to save ${profileType} profile.`);
  //   }
  // };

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
    setSelectedProfileName(backupProfile?.profileName || "__new__");
    setProfiles(remainingProfiles);
    reset(backupProfile || defaultProfile);

    try {
      await Promise.all([
        profilesStorage.setValue(remainingProfiles),
        lastProfileNameStorage.removeValue(),
      ]);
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

  const onProfileSubmit = async (newProfile: Provider | Location) => {
    if (
      selectedProfileName !== newProfile.profileName &&
      profiles.find((p) => p.profileName === newProfile.profileName)
    ) {
      toast.warning(
        `A profile with the name "${newProfile.profileName}" already exists.`
      );
      return;
    }

    const updatedProfiles = selectedProfileName
      ? profiles.filter((p) => p.profileName !== selectedProfileName)
      : [...profiles];

    if (newProfile.isDefault) {
      updatedProfiles.forEach((p) => (p.isDefault = false));
    }

    updatedProfiles.push(newProfile);

    updatedProfiles.sort((a, b) =>
      a.profileName.localeCompare(b.profileName, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );

    setProfiles(updatedProfiles);
    setSelectedProfileName(newProfile.profileName);
    reset(newProfile);

    try {
      await Promise.all([
        profilesStorage.setValue(updatedProfiles),
        lastProfileNameStorage.setValue(newProfile.profileName),
      ]);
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
                {!selectedProfileName || selectedProfileName === "__new__"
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
