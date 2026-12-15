# Saved medications: design

## Intent

On Form 8's Treatment page the physician fills in a table of up to four
medications (Medication, Dose, Frequency, Duration). The owner writes the
same prescriptions over and over (acetaminophen, naproxen, Vimovo,
baclofen, tetanus), almost always one medication at a time. The point is
to save typing on prescriptions written the same way every time, and to
avoid typos in boxes this short.

## What the page has

- Fields `dataElements(prescribedMedication1..4)`, `prescribedDose1..4`,
  `prescribedFrequency1..4`, `prescribedDuration1..4`.
- Maxlengths: medication 20, dose 6, frequency 7, duration 7.
- Only Form 8 has this table; the FAF does not.

## Goals

- Each row gets a "Saved" menu before the medication box; choosing an
  entry fills that row's four boxes (still editable after).
- Each row gets a save button that stores the row's current four values.
- A saved entry is the whole combination, shown as
  "Naproxen · 500mg · BID · 14 days". Two regimens of one drug can both be
  kept; saving an identical combination again does not duplicate it.
- A "Medications" section on the settings page to edit and delete
  entries.
- "Everything" backups include saved medications; restore merges them.
- A "Saved medications" switch under "Filling in the form".

## Non-goals

- Saving groups of medications (owner prescribes one at a time).
- The free-text "treatment plan" box above the table.
- A starter list; automatic saving of anything not explicitly saved.
- The FAF.

## Anti-goals

- Never store anything about the patient: only those four values.
- Never store or fill a value longer than the portal's box allows.
- Nothing leaves the browser.

## Approaches

1. **A menu and save button on each row (chosen).** Filling happens
   exactly where the eye already is, and one pick fills one row, which
   matches prescribing one medication at a time.
2. One picker bar above the table that fills the next empty row. Fewer
   controls, but the user cannot choose the row and must look away from
   the table.
3. Picking in the side panel, as with profiles. Needs the panel open,
   which the on-page profile picker was added to avoid.

## Left to the builder

- Storage key, schema and migration version, following the profile
  pattern in `shared/storage.ts` and `shared/schemas.ts`.
- How the settings page edits an entry (inline row editing is fine).
- How a save is confirmed on the portal page (a brief change on the
  button is enough; no toasts library on the portal).
- Backup format change, keeping old backups readable.
