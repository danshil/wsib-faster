/**
 * Saved medications: one row of Form 8's "Work injury/Illness Medications"
 * table (Treatment page). Only these four values are ever stored, never
 * anything about the patient.
 *
 * No Zod here: the content script imports this file.
 */

/** The table's columns, in order, with the portal's own `maxlength`s. */
export const medicationFields = [
  {
    key: "medication",
    portal: "prescribedMedication",
    label: "Medication",
    max: 20,
  },
  { key: "dose", portal: "prescribedDose", label: "Dose", max: 6 },
  {
    key: "frequency",
    portal: "prescribedFrequency",
    label: "Frequency",
    max: 7,
  },
  { key: "duration", portal: "prescribedDuration", label: "Duration", max: 7 },
] as const;

export interface Medication {
  medication: string;
  dose: string;
  frequency: string;
  duration: string;
}

/** Builds a medication one field at a time. */
export function mapMedication(
  value: (key: keyof Medication, index: number) => string
): Medication {
  return {
    medication: value("medication", 0),
    dose: value("dose", 1),
    frequency: value("frequency", 2),
    duration: value("duration", 3),
  };
}

export const tooLong = (max: number) => `Must be ${max} characters or fewer`;
export const noMedication = "Enter a medication";

/**
 * Trims and checks a row. Plain code rather than Zod so the content script
 * stays small; `MedicationSchema` (shared/schemas.ts) uses the same rules.
 */
export function checkMedication(raw: Medication): {
  medication?: Medication;
  problem?: string;
} {
  const medication = mapMedication((key) => raw[key].trim());
  if (!medication.medication) return { problem: noMedication };
  const over = medicationFields.find((f) => medication[f.key].length > f.max);
  if (over) return { problem: tooLong(over.max) };
  return { medication };
}

/** e.g. "Naproxen · 500mg · BID · 14 days"; empty parts are left out. */
export function medicationLabel(m: Medication): string {
  return medicationFields
    .map((f) => m[f.key].trim())
    .filter(Boolean)
    .join(" · ");
}

/** A unique key per entry (labels can match when parts are empty). */
export function medicationKey(m: Medication): string {
  return JSON.stringify(medicationFields.map((f) => m[f.key]));
}

const normalise = (s: string) =>
  s.trim().replace(/\s+/g, " ").toLocaleLowerCase();

/** Same prescription, ignoring case and surrounding spaces. */
export function sameMedication(a: Medication, b: Medication): boolean {
  return medicationFields.every(
    (f) => normalise(a[f.key]) === normalise(b[f.key])
  );
}

const byLabel = (a: Medication, b: Medication) =>
  medicationLabel(a).localeCompare(medicationLabel(b), undefined, {
    numeric: true,
    sensitivity: "base",
  });

/**
 * Adds `m` (trimmed) to the list. An entry that is the same prescription is
 * replaced, so the newest spelling wins and nothing is duplicated.
 */
export function addMedication(
  list: Medication[],
  m: Medication
): { list: Medication[]; added: boolean } {
  const entry = mapMedication((key) => m[key].trim());
  const kept = list.filter((existing) => !sameMedication(existing, entry));
  return {
    list: [...kept, entry].sort(byLabel),
    added: kept.length === list.length,
  };
}

/** Swaps `old` for its edited version; merges it if it now matches another. */
export function replaceMedication(
  list: Medication[],
  old: Medication,
  next: Medication
): Medication[] {
  return addMedication(
    list.filter((m) => !sameMedication(m, old)),
    next
  ).list;
}
