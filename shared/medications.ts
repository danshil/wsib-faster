/**
 * Saved medications: one row of Form 8's "Work injury/Illness Medications"
 * table (Treatment page). Only these four values are ever stored, never
 * anything about the patient.
 */
import { z } from "zod";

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

const tooLong = (max: number) => `Must be ${max} characters or fewer`;

export const MedicationSchema = z.object({
  medication: z
    .string()
    .trim()
    .min(1, "Enter a medication")
    .max(20, tooLong(20)),
  dose: z.string().trim().max(6, tooLong(6)),
  frequency: z.string().trim().max(7, tooLong(7)),
  duration: z.string().trim().max(7, tooLong(7)),
});

export type Medication = z.infer<typeof MedicationSchema>;

/** e.g. "Naproxen · 500mg · BID · 14 days"; empty parts are left out. */
export function medicationLabel(m: Medication): string {
  return medicationFields
    .map((f) => m[f.key].trim())
    .filter(Boolean)
    .join(" · ");
}

const normalise = (s: string) => s.trim().toLocaleLowerCase();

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
  const entry = Object.fromEntries(
    medicationFields.map((f) => [f.key, m[f.key].trim()])
  ) as Medication;
  const kept = list.filter((existing) => !sameMedication(existing, entry));
  return {
    list: [...kept, entry].sort(byLabel),
    added: kept.length === list.length,
  };
}
