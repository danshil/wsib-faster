import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { WxtStorageItem } from "wxt/utils/storage";
import { FormProvider, useForm, type DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import type { Location, Provider } from "@/shared/schemas";
import {
  makeDefault,
  removeProfile,
  restoreProfile,
  storeProfile,
} from "@/shared/profiles";
import ManagedList from "./ManagedList";
import ProfileIdentityFields from "./ProfileIdentityFields";

type Profile = Provider | Location;

interface ProfileListProps<T extends Profile> {
  profileType: T["type"];
  schema: z.ZodType<T, T>;
  storage: WxtStorageItem<T[], Record<string, unknown>>;
  /** The profile chosen for the forms (side panel / portal picker). */
  lastNameStorage: WxtStorageItem<string | undefined, Record<string, unknown>>;
  /** The side panel's fields for this kind (ProviderFields / LocationFields). */
  fields: ReactNode;
  summary: (profile: T) => string;
  emptyProfile: T;
}

function ProfileEditor<T extends Profile>({
  profile,
  profileType,
  schema,
  storage,
  lastNameStorage,
  fields,
  emptyProfile,
  onDone,
}: Omit<ProfileListProps<T>, "summary"> & {
  /** Undefined for a new profile. */
  profile: T | undefined;
  onDone: () => void;
}) {
  const [problem, setProblem] = useState<string>();
  const form = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues: (profile ?? emptyProfile) as DefaultValues<T>,
  });
  const { handleSubmit, trigger, reset, formState } = form;
  // Read during render so react-hook-form keeps it up to date.
  const { isDirty } = formState;
  const [changedElsewhere, setChangedElsewhere] = useState(false);
  const seen = useRef(JSON.stringify(profile));
  const opened = profile !== undefined;
  const label = profile?.profileName;

  // Show what needs fixing as soon as a saved profile is opened.
  useEffect(() => {
    if (opened) trigger();
  }, [opened, trigger]);

  // Saved elsewhere (e.g. the side panel) while open here: show the new
  // values, or warn if the user has unsaved changes here.
  const onSavedElsewhere = useEffectEvent((latest: T) => {
    const now = JSON.stringify(latest);
    if (now === seen.current) return;
    seen.current = now;
    if (isDirty) {
      setChangedElsewhere(true);
      return;
    }
    reset(latest as DefaultValues<T>);
    trigger();
  });
  useEffect(() => {
    if (label === undefined) return;
    return storage.watch((list) => {
      const latest = list?.find((p) => p.profileName === label);
      if (latest) onSavedElsewhere(latest);
    });
  }, [storage, label]);

  async function save(values: T) {
    const { error } = await storeProfile(
      { profiles: storage, lastName: lastNameStorage },
      profile?.profileName,
      values
    );
    if (error) {
      setProblem(error);
      return;
    }
    toast.success(`Saved “${values.profileName}”.`);
    onDone();
  }

  return (
    <FormProvider {...form}>
      <form
        onSubmit={handleSubmit(save)}
        // A message about the last Save goes once anything is typed.
        onChange={() => setProblem(undefined)}
        className="bg-muted/40 dark:bg-muted/20 grid gap-3 px-4 py-4"
      >
        <FieldGroup className="gap-2">
          <ProfileIdentityFields profileType={profileType} />
          {fields}
        </FieldGroup>
        {changedElsewhere && (
          <p role="status" className="text-muted-foreground text-sm">
            This profile was changed elsewhere since you opened it. Saving
            replaces those changes.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {problem && (
            <p role="alert" className="text-destructive mr-auto text-sm">
              {problem}
            </p>
          )}
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={formState.isSubmitting}>
            Save
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}

/** Providers or locations on the settings page, in the standard list. */
export default function ProfileList<T extends Profile>(
  props: ProfileListProps<T>
) {
  const { profileType, schema, storage, summary } = props;
  const [list, setList] = useState<T[]>([]);

  useEffect(() => {
    storage.getValue().then(setList);
    return storage.watch((value) => setList(value ?? []));
  }, [storage]);

  async function remove(profile: T) {
    await storage.setValue(
      removeProfile(await storage.getValue(), profile.profileName)
    );
    toast(`Deleted “${profile.profileName}”.`, {
      action: {
        label: "Undo",
        onClick: async () =>
          storage.setValue(restoreProfile(await storage.getValue(), profile)),
      },
    });
  }

  async function setDefault(profile: T) {
    await storage.setValue(
      makeDefault(await storage.getValue(), profile.profileName)
    );
    toast.success(
      `“${profile.profileName}” is now the default ${profileType}.`
    );
  }

  return (
    <ManagedList
      items={list}
      itemKey={(p) => p.profileName}
      title={(p) => p.profileName}
      itemName={(p) => p.profileName}
      summary={summary}
      tags={(p) => [
        ...(p.isDefault ? ["Default"] : []),
        ...(schema.safeParse(p).success ? [] : ["Needs fixing"]),
      ]}
      actions={(p) =>
        !p.isDefault && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDefault(p)}
            aria-label={`Make ${p.profileName} the default`}
          >
            <Star /> Make default
          </Button>
        )
      }
      renderEditor={(p, close) => (
        <ProfileEditor {...props} profile={p} onDone={close} />
      )}
      onDelete={remove}
      addLabel={`Add ${profileType}`}
      emptyText={`No ${profileType}s yet.`}
    />
  );
}
