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
import type { ZodMiniType } from "zod/mini";
import {
  LocationSchema,
  MedicationSchema,
  ProviderSchema,
  type Location,
  type Provider,
} from "@/shared/schemas";
import { addMedication, type Medication } from "@/shared/medications";

/**
 * What a backup holds: one part ("features" is the feature settings), or
 * everything ("snapshot").
 */
export const backupKinds = [
  "providers",
  "locations",
  "medications",
  "features",
  "snapshot",
] as const;
export type BackupKind = (typeof backupKinds)[number];

export interface BackupContents {
  providers?: Provider[];
  locations?: Location[];
  medications?: Medication[];
  settings?: Record<string, boolean>;
}

/** File format (unchanged from earlier versions, so old backups still load). */
export interface BackupFile {
  type: BackupKind;
  exportDate: string;
  snapshot: {
    savedProviders?: unknown;
    savedLocations?: unknown;
    savedMedications?: unknown;
    settings?: unknown;
  };
}

export function createBackup(
  kind: BackupKind,
  data: Required<BackupContents>,
  now = new Date()
): BackupFile {
  const has = (part: BackupKind) => kind === part || kind === "snapshot";
  return {
    type: kind,
    exportDate: now.toISOString(),
    snapshot: {
      ...(has("providers") && { savedProviders: data.providers }),
      ...(has("locations") && { savedLocations: data.locations }),
      ...(has("medications") && { savedMedications: data.medications }),
      ...(has("features") && { settings: data.settings }),
    },
  };
}

/** An imported profile with fields that break the side panel's rules. */
export interface NeedsFixing {
  type: "provider" | "location";
  profileName: string;
  /** e.g. "Phone number: Must be 25 characters or fewer" */
  problems: string[];
}

export interface ReadBackup extends BackupContents {
  /** Imported, but with fields to fix in the side panel. */
  needsFixing: NeedsFixing[];
  /** Entries that are not usable profiles at all (e.g. no name), so skipped. */
  skipped: number;
  /** Saved medications that break the rules, so skipped. */
  skippedMedications: number;
}

const fieldLabels: Record<string, string> = {
  profileName: "Profile label",
  providerName: "Provider name",
  designation: "Designation",
  otherDesignation: "Other designation",
  invoiceNum: "Invoice number",
  hstNumber: "HST number",
  streetAddress: "Street address",
  city: "City",
  postalCode: "Postal code",
  country: "Country",
  province: "Province/state",
  phoneNumber: "Phone number",
  faxNumber: "Fax number",
};

/**
 * Accepts any entry that is recognisably a profile: a name, with text
 * fields that are text. Used to keep profiles that fail the full rules (for
 * example, after a rule changed), so the user can fix them instead of losing
 * them.
 */
const text = z.string().catch("");
const usableProfile = {
  provider: z.object({
    profileName: z.string().trim().min(1),
    isDefault: z.boolean().catch(false),
    providerName: text,
    designation: text,
    otherDesignation: z.string().optional().catch(undefined),
    invoiceNum: text,
    hstNumber: text,
  }),
  location: z.object({
    profileName: z.string().trim().min(1),
    isDefault: z.boolean().catch(false),
    streetAddress: text,
    city: text,
    postalCode: text,
    country: text,
    province: text,
    phoneNumber: text,
    faxNumber: text,
  }),
};

/**
 * Profiles were stored as a name → profile map before version 3, and before
 * version 2 had no `type`; backups from then hold that shape.
 */
function profilesFrom<T>(
  raw: unknown,
  type: "provider" | "location",
  schema: ZodMiniType<T>
): { profiles: T[]; needsFixing: NeedsFixing[]; skipped: number } | undefined {
  if (raw == null) return undefined;
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "object"
      ? Object.values(raw)
      : [];
  const profiles: T[] = [];
  const needsFixing: NeedsFixing[] = [];
  let skipped = 0;
  for (const item of list) {
    const candidate =
      item && typeof item === "object" ? { ...item, type } : item;
    const strict = schema.safeParse(candidate);
    if (strict.success) {
      profiles.push(strict.data);
      continue;
    }
    const usable = usableProfile[type].safeParse(candidate);
    if (!usable.success) {
      skipped++;
      continue;
    }
    // Keep it as it is; the side panel shows what to fix when it is opened.
    profiles.push({ ...usable.data, type } as T);
    needsFixing.push({
      type,
      profileName: usable.data.profileName,
      problems: strict.error.issues.map((issue) => {
        const field = String(issue.path[0] ?? "");
        return `${fieldLabels[field] ?? field}: ${issue.message}`;
      }),
    });
  }
  return { profiles, needsFixing, skipped };
}

/** Saved medications in a backup; entries that break the rules are skipped. */
function medicationsFrom(
  raw: unknown
): { list: Medication[]; skipped: number } | undefined {
  if (!Array.isArray(raw)) return undefined;
  const list: Medication[] = [];
  for (const item of raw) {
    const parsed = MedicationSchema.safeParse(item);
    if (parsed.success) list.push(parsed.data);
  }
  return { list, skipped: raw.length - list.length };
}

/** Reads a parsed backup file. Throws if it is not a WSIB Faster backup. */
export function readBackup(file: unknown): ReadBackup {
  const parsed = z
    .object({
      type: z.enum(backupKinds),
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
  const medications = medicationsFrom(snapshot.savedMedications);
  const settings = z
    .record(z.string(), z.boolean())
    .safeParse(snapshot.settings);

  return {
    providers: providers?.profiles,
    locations: locations?.profiles,
    medications: medications?.list,
    settings: settings.success ? settings.data : undefined,
    needsFixing: [
      ...(providers?.needsFixing ?? []),
      ...(locations?.needsFixing ?? []),
    ],
    skipped: (providers?.skipped ?? 0) + (locations?.skipped ?? 0),
    skippedMedications: medications?.skipped ?? 0,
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
>(existing: T[], fromFile: T[]): MergeResult<T> {
  // A file may repeat a label; keep the last one, as saving would.
  const incoming = [
    ...new Map(fromFile.map((p) => [p.profileName, p])).values(),
  ];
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

/** Adds imported medications to saved ones, without duplicates. */
export function mergeMedications(
  existing: Medication[],
  incoming: Medication[]
): { merged: Medication[]; added: number } {
  let merged = existing;
  let added = 0;
  for (const m of incoming) {
    const result = addMedication(merged, m);
    merged = result.list;
    if (result.added) added++;
  }
  return { merged, added };
}
