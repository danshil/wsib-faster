import { useEffect, useEffectEvent, useRef } from "react";
import type { DefaultValues, Path, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import type { WxtStorageItem } from "wxt/utils/storage";
import type { Location, Provider } from "@/shared/schemas";
import { fieldLabels } from "@/shared/profiles";

const listNames = new Intl.ListFormat("en-CA");

/**
 * Keeps an open profile editor in step with what is saved elsewhere (the side
 * panel, the settings page, an import). The last saved value wins: boxes
 * saved elsewhere show the new value, even over typing; typing in the other
 * boxes stays.
 *
 * `track` says which saved profile is being edited (undefined for a new one)
 * and returns the one before. Call it when opening another profile, and before
 * saving or deleting, so the editor does not react to its own change.
 * `tracked` returns the current one.
 */
export function useFollowSaved<T extends Provider | Location>(
  form: UseFormReturn<T>,
  storage: WxtStorageItem<T[], Record<string, unknown>>,
  opened: T | undefined,
  /** The profile is no longer in the list: renamed or deleted. */
  onGone: (before: T, list: T[]) => void
) {
  const saved = useRef(opened);

  const onList = useEffectEvent((list: T[]) => {
    const before = saved.current;
    if (!before) return;
    const latest = list.find((p) => p.profileName === before.profileName);
    if (!latest) {
      saved.current = undefined;
      onGone(before, list);
      return;
    }
    // Older profiles can lack a field that is now saved as "".
    const differs = (a: T, b: T, key: keyof T) =>
      (a[key] ?? "") !== (b[key] ?? "");
    const keys = Object.keys(latest) as (keyof T & string)[];
    const changed = keys.filter((key) => differs(latest, before, key));
    if (changed.length === 0) return;
    saved.current = latest;

    const typed = { ...form.getValues() };
    form.reset(latest as DefaultValues<T>, { keepDirtyValues: true });
    for (const key of changed) {
      // `keepDirtyValues` kept what was typed here; the saved value wins.
      form.setValue(key as unknown as Path<T>, latest[key] as never, {
        shouldDirty: true,
      });
    }
    form.trigger();

    if (!keys.some((key) => differs(typed, before, key))) return;
    const replaced = changed.some(
      (key) => differs(typed, before, key) && differs(typed, latest, key)
    );
    const names = changed.map((key) => fieldLabels[key] ?? key);
    toast.info(
      `${listNames.format(names)} changed for “${latest.profileName}”.`,
      {
        description: replaced
          ? "The saved value replaced what you had typed."
          : undefined,
      }
    );
  });

  useEffect(() => storage.watch((list) => onList(list ?? [])), [storage]);

  return {
    tracked: () => saved.current,
    track: (profile: T | undefined) => {
      const before = saved.current;
      saved.current = profile;
      return before;
    },
  };
}
