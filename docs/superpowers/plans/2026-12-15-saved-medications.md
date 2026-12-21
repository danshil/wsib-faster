# Saved medications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Save a medication row (medication, dose, frequency, duration) on Form 8's Treatment page and fill a row from a saved entry later.

**Architecture:** A pure module `shared/medications.ts` owns the type, limits, labels and list rules; a WXT storage item holds the list. A portal feature adds a "Saved" menu and a save button to each of the four table rows. Backups and the settings page reuse the same module.

**Tech Stack:** WXT 0.21 (explicit imports), TypeScript, Zod 4, React 19, Tailwind 4, Vitest + happy-dom, `wxt/testing/fake-browser`.

**Spec:** `docs/superpowers/specs/2026-12-15-saved-medications-design.md`

## Global Constraints

- Only these four values are ever stored: medication (max 20), dose (max 6), frequency (max 7), duration (max 7). Nothing about the patient.
- Portal fields: `dataElements(prescribedMedicationN)`, `prescribedDoseN`, `prescribedFrequencyN`, `prescribedDurationN`, N = 1..4. Form 8 only.
- Entry label format: `Naproxen · 500mg · BID · 14 days` (empty parts left out).
- Controls added to the portal have no `name` (the portal must never submit them).
- Explicit imports (`imports: false`); Canadian spelling; sentence case in UI copy.
- No personal data in code, tests or fixtures; run the privacy sweep from AGENTS.md before each commit.
- Each task ends with `npm run check` and `npx vitest --run` passing.

## Review Focus

1. Saving a row whose medication box is empty: nothing is saved, and the save button says why.
2. Saving the same combination twice, differing only in case or spaces: no duplicate; the newest spelling is kept.
3. A saved list changed in another tab or on the settings page while the Treatment page is open: every row's menu updates.
4. Filling a row that already has text: the four boxes are replaced, and the portal sees `input` and `change` events.
5. Restoring an old backup with no medications: profiles import as before and saved medications are untouched.

---

### Task 1: Medication data and storage

**Files:**

- Create: `shared/medications.ts`
- Modify: `shared/storage.ts`
- Test: `test/medications.test.ts`

**Interfaces:**

- Produces:
  - `MedicationSchema` (Zod object: `medication` trimmed, 1–20; `dose` 0–6; `frequency` 0–7; `duration` 0–7; all trimmed strings).
  - `type Medication = z.infer<typeof MedicationSchema>`
  - `medicationFields: { key: keyof Medication; portal: string; label: string; max: number }[]` in table order, with `portal` = `prescribedMedication` / `prescribedDose` / `prescribedFrequency` / `prescribedDuration` and labels Medication / Dose / Frequency / Duration.
  - `medicationLabel(m: Medication): string`
  - `sameMedication(a: Medication, b: Medication): boolean` (all four compared trimmed, case-insensitive)
  - `addMedication(list: Medication[], m: Medication): { list: Medication[]; added: boolean }` (replaces a same entry with `m`; result sorted by label, numeric, base sensitivity)
  - `storageConfig.savedMedications`: `storage.defineItem<Medication[]>("local:savedMedications", { fallback: [], version: 1 })`

- [ ] **Step 1: Write the failing tests** in `test/medications.test.ts`:
  - `medicationLabel({medication:"Naproxen",dose:"500mg",frequency:"BID",duration:"14 days"})` → `"Naproxen · 500mg · BID · 14 days"`; with dose and duration empty → `"Tetanus · Once"`.
  - `MedicationSchema` rejects an empty medication, a 21-character medication, a 7-character dose, an 8-character frequency or duration; accepts the limits exactly; trims `"  Baclofen "` to `"Baclofen"`.
  - `addMedication([], naproxen)` → `{added:true}`; adding `{...naproxen, medication:"NAPROXEN "}` → `{added:false}`, one entry, medication `"NAPROXEN"`.
  - `addMedication` keeps a second regimen of the same drug (dose differs) and sorts `["Naproxen 375", "Naproxen 500", "Acetaminophen"]` to Acetaminophen first.
  - `storageConfig.savedMedications.getValue()` is `[]` after `fakeBrowser.reset()`.
- [ ] **Step 2: Run** `npx vitest --run test/medications.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `shared/medications.ts` and the storage item.
- [ ] **Step 4: Run** `npx vitest --run test/medications.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** "Saved medications: data and storage".

### Task 2: Menu and save button on the Treatment page

**Files:**

- Create: `features/saved-medications.ts`
- Modify: `features/index.ts` (add to `features` after `defaultValues`, and to `featuresForDisplay` after `dateShortcuts`)
- Test: `test/saved-medications.test.ts`

**Interfaces:**

- Consumes: everything Task 1 produces.
- Produces:
  - `medicationRows(doc?: Document): HTMLInputElement[][]` — for N = 1..4, the four inputs in `medicationFields` order; rows missing any input are left out.
  - `fillRow(row: HTMLInputElement[], m: Medication): void` — sets each value (clipped to the input's `maxLength` when > 0), dispatches bubbling `input` then `change` on each.
  - `readRow(row: HTMLInputElement[]): Medication` (values not yet validated)
  - `addMedicationControls(): Promise<() => void>` — adds controls, returns cleanup (unwatch).
  - Feature: `id: "savedMedications"`, `group: "fill"`, `label: "Saved medications"`, `description: "Adds a menu to fill each medication row on Form 8, and a button to save a row."`, `defaultEnabled: true`, `appliesTo` the Treatment page (has `prescribedMedication1`).

Controls per row: a `<select>` (class `defaulttext`, first option `Saved…` disabled placeholder, then one option per entry with the label as text) inserted before the medication input's cell content, and a `<button type="button">` (class `button button_hover`, text `Save`) after the duration input. Ids `wsib-faster-med-select-N` / `wsib-faster-med-save-N`. Choosing fills that row then resets the select to the placeholder. Save: if `MedicationSchema` fails, set button `title` to the first problem and text `Fix first` for 2 s; otherwise `addMedication` → store, text `Saved` (or `Already saved`) for 2 s. Watch `savedMedications` and rebuild every select.

- [ ] **Step 1: Write the failing tests** (load `form8TreatmentAndRtw` with `loadPage`; `fakeBrowser.reset()` in `beforeEach`):
  - `medicationRows()` has 4 rows of 4 inputs; on `fafTreatmentAndRtw` it is `[]` and `addMedicationControls()` adds nothing.
  - With one saved entry, each row's select has 2 options and the entry's label; choosing it in row 2 fills `prescribedMedication2` … `prescribedDuration2` and fires `change` (spy listener on the document).
  - Filling a row that has old text replaces all four values.
  - Typing values into row 3 and clicking save stores exactly one entry with those four values; clicking again leaves one entry and the button reads `Already saved`.
  - Clicking save on an empty row stores nothing; button reads `Fix first`.
  - Writing a new list to storage (as if from another tab) updates every select's options.
  - Added selects and buttons have no `name` attribute; running twice adds no duplicate controls.
- [ ] **Step 2: Run** `npx vitest --run test/saved-medications.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the feature module and register it.
- [ ] **Step 4: Run** `npx vitest --run`. Expected: all PASS (the feature-registry tests cover the new id).
- [ ] **Step 5: Commit** "Saved medications on the Treatment page".

### Task 3: Backups include saved medications

**Files:**

- Modify: `shared/backup.ts`, `components/DataManagement.tsx`
- Test: `test/backup.test.ts`

**Interfaces:**

- Consumes: `MedicationSchema`, `Medication`, `addMedication`.
- Produces:
  - `BackupContents.medications?: Medication[]`; `createBackup("snapshot", …)` writes `snapshot.savedMedications`; providers-only and locations-only backups do not.
  - `ReadBackup.medications?: Medication[]` (invalid entries counted in `skipped`).
  - `mergeMedications(existing: Medication[], incoming: Medication[]): { merged: Medication[]; added: number }` using `addMedication`.
  - `planImport` summary adds `plural(added, "new medication")` when the file has medications.

- [ ] **Step 1: Write the failing tests:**
  - A snapshot round-trips two medications through `createBackup` → JSON → `readBackup`.
  - `createBackup("providers", …)` has no `savedMedications`.
  - An old snapshot without `savedMedications` reads with `medications` undefined (existing fixture test stays green).
  - One invalid entry (21-character medication) in `savedMedications` increases `skipped` by 1; the valid one is kept.
  - `mergeMedications([naproxen], [naproxenUpper, baclofen])` → 2 entries, `added: 1`.
- [ ] **Step 2: Run** `npx vitest --run test/backup.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** backup changes and wire `DataManagement` (export reads `savedMedications`; import writes merged list).
- [ ] **Step 4: Run** `npx vitest --run`. Expected: PASS.
- [ ] **Step 5: Commit** "Backups include saved medications".

### Task 4: Medications section on the settings page

**Files:**

- Create: `components/Medications.tsx`
- Modify: `components/Options.tsx` (between Features and Profiles and backups), `components/About.tsx` (privacy line mentions saved medications), `AGENTS.md` / `README.md` feature lists if they enumerate features

**Interfaces:**

- Consumes: `storageConfig.savedMedications`, `MedicationSchema`, `medicationFields`, `medicationLabel`, `addMedication`; `SettingsSection`, `SettingsGroup`, `SettingsRow` from `components/SettingsPanel.tsx`.

Section title "Saved medications", description "Save a row on Form 8's Treatment page to add it here." Empty state inside a group: "No saved medications yet." Each entry is a row: label as title; controls Edit (outline, `Pencil` icon) and Delete (ghost, `Trash2`, `aria-label="Delete <label>"`). Edit turns the row into four `Input`s with `maxLength` from `medicationFields`, plus Save / Cancel; Save validates with `MedicationSchema` (show the first message under the inputs), replaces the entry, de-duplicates via `addMedication`. Delete removes immediately and shows a `toast` with an Undo action.

- [ ] **Step 1: Implement** the component and place it.
- [ ] **Step 2: Run** `npm run check && npx vitest --run && npx wxt build`. Expected: all pass.
- [ ] **Step 3: Screenshot** `options.html` (light and dark) with three stubbed medications and with none; check spacing matches the other sections, editing fits on one row at 760 px and wraps cleanly below.
- [ ] **Step 4: Screenshot** the Treatment fixture page with the feature running; check the menus and buttons fit the portal's table without widening it past the page.
- [ ] **Step 5: Privacy sweep, commit** "Saved medications on the settings page", push to `claude/adoring-bell-dc24qw`.
