import { defineFeature } from "./define";
import { byDataElement } from "@/portal/fields";
import {
  addMedication,
  checkMedication,
  mapMedication,
  medicationFields,
  medicationLabel,
  type Medication,
} from "@/shared/medications";
import { storageConfig } from "@/shared/storage";

const ROWS = [1, 2, 3, 4];
const FEEDBACK_MS = 2000;

/**
 * Form 8's medication table: for each row that has all four boxes, its
 * Medication, Dose, Frequency and Duration inputs, in that order.
 */
export function medicationRows(doc: Document = document): HTMLInputElement[][] {
  return ROWS.map((n) =>
    medicationFields.map((f) =>
      doc.querySelector<HTMLInputElement>(byDataElement(`${f.portal}${n}`))
    )
  ).filter((row): row is HTMLInputElement[] => row.every(Boolean));
}

/** Fills a row, replacing what is there, and lets the page know. */
export function fillRow(row: HTMLInputElement[], m: Medication) {
  medicationFields.forEach((f, i) => {
    const input = row[i];
    if (!input) return;
    const value = m[f.key];
    input.value = input.maxLength > 0 ? value.slice(0, input.maxLength) : value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

/** A row's current values, not yet checked. */
export function readRow(row: HTMLInputElement[]): Medication {
  return mapMedication((_, i) => row[i]?.value ?? "");
}

function option(value: string, text: string) {
  return Object.assign(document.createElement("option"), {
    value,
    textContent: text,
  });
}

/** Shows a short message on the button, then puts "Save" back. */
function flash(button: HTMLButtonElement, text: string, title = "") {
  button.textContent = text;
  button.title = title;
  clearTimeout(Number(button.dataset.timer));
  button.dataset.timer = String(
    setTimeout(() => {
      button.textContent = "Save";
      button.title = "Save this row to fill it in again later";
    }, FEEDBACK_MS)
  );
}

/**
 * Adds a "Saved…" menu and a Save button to each row of the medication
 * table, except rows the portal shows read-only (every box disabled).
 * Returns a function that stops following the saved list.
 */
export async function addMedicationControls(): Promise<() => void> {
  const rows = medicationRows();
  const editable = (row: HTMLInputElement[]) =>
    row.some((input) => !input.disabled);
  if (
    !rows.some(editable) ||
    document.querySelector('[id^="wsib-faster-med-"]')
  )
    return () => {};

  let saved = await storageConfig.savedMedications.getValue();
  const selects: HTMLSelectElement[] = [];

  rows.forEach((row, i) => {
    if (!editable(row)) return;
    const n = i + 1;
    const [medicationInput, , , durationInput] = row;

    // No `name`: the portal must never submit these with the form.
    const select = Object.assign(document.createElement("select"), {
      id: `wsib-faster-med-select-${n}`,
      className: "defaulttext",
      title: "Fill this row with a saved medication",
      style: "max-width: 9em; margin-right: 4px;",
    });
    select.addEventListener("change", () => {
      const chosen = saved[Number(select.value)];
      if (chosen) fillRow(row, chosen);
      select.selectedIndex = 0;
    });
    medicationInput?.before(select);
    selects.push(select);

    const button = Object.assign(document.createElement("button"), {
      id: `wsib-faster-med-save-${n}`,
      type: "button",
      className: "button button_hover",
      textContent: "Save",
      title: "Save this row to fill it in again later",
      style: "margin-left: 4px;",
    });
    button.addEventListener("click", async () => {
      const { medication, problem } = checkMedication(readRow(row));
      if (!medication) {
        flash(button, "Fix first", problem);
        return;
      }
      const current = await storageConfig.savedMedications.getValue();
      const result = addMedication(current, medication);
      await storageConfig.savedMedications.setValue(result.list);
      flash(button, result.added ? "Saved" : "Already saved");
    });
    durationInput?.after(button);
  });

  function render(list: Medication[]) {
    saved = list;
    for (const select of selects) {
      const placeholder = option("", "Saved…");
      placeholder.disabled = true;
      select.replaceChildren(
        placeholder,
        ...list.map((m, i) => option(String(i), medicationLabel(m)))
      );
      select.selectedIndex = 0;
      // Nothing saved yet: only the Save buttons show.
      select.hidden = list.length === 0;
    }
  }

  render(saved);
  return storageConfig.savedMedications.watch((list) => render(list ?? []));
}

export default defineFeature({
  id: "savedMedications",
  label: "Saved medications",
  description:
    "Adds a menu to fill each medication row on Form 8, and a button to save a row.",
  group: "fill",
  defaultEnabled: true,
  async run({ ctx }) {
    const unwatch = await addMedicationControls();
    ctx?.onInvalidated(unwatch);
  },
});
