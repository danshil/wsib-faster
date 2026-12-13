/**
 * Backup files: what goes in them, and how an import is merged into what the
 * user already has.
 *
 * WXT's `storage.snapshot` / `restoreSnapshot` copy whole storage keys: a
 * restore replaces the entire provider list with the file's list. Users expect
 * an import to *add* profiles, replacing only those with the same name, so
 * the merge is done here, one profile at a time, and every profile is checked
 * against the same schema the side panel uses.
 */
import { z } from "zod";
import {
  LocationSchema,
  ProviderSchema,
  type Location,
  type Provider,
} from "@/shared/schemas";

export type BackupKind = "providers" | "locations" | "snapshot";

export interface BackupContents {
  providers?: Provider[];
  locations?: Location[];
  settings?: Record<string, boolean>;
}

/** File format (unchanged from earlier versions, so old backups still load). */
export interface BackupFile {
  type: BackupKind;
  exportDate: string;
  snapshot: {
    savedProviders?: unknown;
    savedLocations?: unknown;
    settings?: unknown;
  };
}

export function createBackup(
  kind: BackupKind,
  data: Required<BackupContents>,
  now = new Date()
): BackupFile {
  return {
    type: kind,
    exportDate: now.toISOString(),
    snapshot: {
      ...(kind !== "locations" && { savedProviders: data.providers }),
      ...(kind !== "providers" && { savedLocations: data.locations }),
      ...(kind === "snapshot" && { settings: data.settings }),
    },
  };
}

export interface ReadBackup extends BackupContents {
  /** Profiles in the file that failed validation and were skipped. */
  skipped: number;
}

/**
 * Profiles were stored as a name → profile map before version 3, and before
 * version 2 had no `type`; backups from then hold that shape.
 */
function profilesFrom<T>(
  raw: unknown,
  type: "provider" | "location",
  schema: z.ZodType<T>
): { profiles: T[]; skipped: number } | undefined {
  if (raw == null) return undefined;
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "object"
      ? Object.values(raw)
      : [];
  const profiles: T[] = [];
  let skipped = 0;
  for (const item of list) {
    const result = schema.safeParse(
      item && typeof item === "object" ? { type, ...item } : item
    );
    if (result.success) profiles.push(result.data);
    else skipped++;
  }
  return { profiles, skipped };
}

/** Reads a parsed backup file. Throws if it is not a WSIB Faster backup. */
export function readBackup(file: unknown): ReadBackup {
  const parsed = z
    .object({
      type: z.enum(["providers", "locations", "snapshot"]),
      snapshot: z.record(z.string(), z.unknown()),
    })
    .safeParse(file);
  if (!parsed.success) {
    throw new Error("This file is not a WSIB Faster backup.");
  }
  const { snapshot } = parsed.data;

  const providers = profilesFrom(
    snapshot.savedProviders,
    "provider",
    ProviderSchema
  );
  const locations = profilesFrom(
    snapshot.savedLocations,
    "location",
    LocationSchema
  );
  const settings = z
    .record(z.string(), z.boolean())
    .safeParse(snapshot.settings);

  return {
    providers: providers?.profiles,
    locations: locations?.profiles,
    settings: settings.success ? settings.data : undefined,
    skipped: (providers?.skipped ?? 0) + (locations?.skipped ?? 0),
  };
}

export interface MergeResult<T> {
  merged: T[];
  added: number;
  replaced: number;
}

/**
 * Adds imported profiles to existing ones. An imported profile replaces an
 * existing one with the same name; all other existing profiles are kept.
 * If the import marks a profile as the default, it becomes the only default.
 */
export function mergeByName<
  T extends { profileName: string; isDefault: boolean },
>(existing: T[], incoming: T[]): MergeResult<T> {
  const incomingNames = new Set(incoming.map((p) => p.profileName));
  const newDefault = incoming.some((p) => p.isDefault);

  const kept = existing
    .filter((p) => !incomingNames.has(p.profileName))
    .map((p) => (newDefault && p.isDefault ? { ...p, isDefault: false } : p));
  const replaced = existing.length - kept.length;

  return {
    merged: [...kept, ...incoming].sort((a, b) =>
      a.profileName.localeCompare(b.profileName, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    ),
    added: incoming.length - replaced,
    replaced,
  };
}
