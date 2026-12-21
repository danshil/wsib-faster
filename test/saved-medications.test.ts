/** Saved medications on Form 8's Treatment page (features/saved-medications.ts). */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import {
  addMedicationControls,
  fillRow,
  medicationRows,
} from "@/features/saved-medications";
import type { Medication } from "@/shared/medications";
import { storageConfig } from "@/shared/storage";
import { byDataElement } from "@/portal/fields";
import { loadPage, makeReadOnly } from "./portal";

const naproxen: Medication = {
  medication: "Naproxen",
  dose: "500mg",
  frequency: "BID",
  duration: "14 days",
};
const baclofen: Medication = {
  medication: "Baclofen",
  dose: "10mg",
  frequency: "TID",
  duration: "7 days",
};

const field = (name: string) =>
  document.querySelector<HTMLInputElement>(byDataElement(name))!;
const select = (n: number) =>
  document.querySelector<HTMLSelectElement>(`#wsib-faster-med-select-${n}`)!;
const saveButton = (n: number) =>
  document.querySelector<HTMLButtonElement>(`#wsib-faster-med-save-${n}`)!;
const rowValues = (n: number) =>
  ["Medication", "Dose", "Frequency", "Duration"].map(
    (c) => field(`prescribed${c}${n}`).value
  );
const type = (n: number, values: string[]) =>
  ["Medication", "Dose", "Frequency", "Duration"].forEach((c, i) => {
    field(`prescribed${c}${n}`).value = values[i]!;
  });

beforeEach(() => {
  fakeBrowser.reset();
  loadPage("form8TreatmentAndRtw");
});

describe("medicationRows", () => {
  it("finds the four rows of four boxes on Form 8", () => {
    const rows = medicationRows();
    expect(rows).toHaveLength(4);
    rows.forEach((row) => expect(row).toHaveLength(4));
  });

  it("finds nothing on the FAF, which has no medication table", async () => {
    loadPage("fafTreatmentAndRtw");
    expect(medicationRows()).toEqual([]);
    await addMedicationControls();
    expect(document.querySelector("[id^=wsib-faster-med-]")).toBeNull();
  });
});

describe("fillRow", () => {
  it("replaces existing text and tells the page", () => {
    const changed = vi.fn();
    const input = vi.fn();
    document.addEventListener("change", changed);
    document.addEventListener("input", input);
    type(1, ["Old", "1", "2", "3"]);
    fillRow(medicationRows()[0]!, naproxen);
    expect(rowValues(1)).toEqual(["Naproxen", "500mg", "BID", "14 days"]);
    expect(changed).toHaveBeenCalledTimes(4);
    expect(input).toHaveBeenCalledTimes(4);
    document.removeEventListener("change", changed);
    document.removeEventListener("input", input);
  });
});

describe("addMedicationControls", () => {
  it("adds a menu that fills its own row", async () => {
    await storageConfig.savedMedications.setValue([naproxen]);
    await addMedicationControls();
    expect(select(2).options).toHaveLength(2);
    expect(select(2).options[1]!.textContent).toBe(
      "Naproxen · 500mg · BID · 14 days"
    );
    select(2).value = select(2).options[1]!.value;
    select(2).dispatchEvent(new Event("change", { bubbles: true }));
    expect(rowValues(2)).toEqual(["Naproxen", "500mg", "BID", "14 days"]);
    expect(rowValues(1)).toEqual(["", "", "", ""]);
    // Back to the placeholder, so the same entry can be chosen again.
    expect(select(2).selectedIndex).toBe(0);
  });

  it("adds nothing to rows the portal shows read-only", async () => {
    await storageConfig.savedMedications.setValue([naproxen]);
    makeReadOnly();
    field("prescribedMedication4").disabled = false; // one row still open
    await addMedicationControls();
    expect(document.querySelectorAll("[id^=wsib-faster-med-]")).toHaveLength(2);
    expect(select(1)).toBeNull();
    expect(saveButton(1)).toBeNull();
    expect(select(4)).not.toBeNull();
    expect(saveButton(4)).not.toBeNull();
  });

  it("saves a row once", async () => {
    await addMedicationControls();
    type(3, ["Naproxen", "500mg", "BID", "14 days"]);
    saveButton(3).click();
    await vi.waitFor(async () =>
      expect(await storageConfig.savedMedications.getValue()).toEqual([
        naproxen,
      ])
    );
    await vi.waitFor(() => expect(saveButton(3).textContent).toBe("Saved"));
    type(3, ["naproxen ", "500MG", "BID", "14 days"]);
    saveButton(3).click();
    await vi.waitFor(() =>
      expect(saveButton(3).textContent).toBe("Already saved")
    );
    expect(await storageConfig.savedMedications.getValue()).toHaveLength(1);
  });

  it("does not save an empty row", async () => {
    await addMedicationControls();
    saveButton(4).click();
    await vi.waitFor(() => expect(saveButton(4).textContent).toBe("Fix first"));
    expect(saveButton(4).title).toBe("Enter a medication");
    expect(await storageConfig.savedMedications.getValue()).toEqual([]);
  });

  it("updates every menu when the saved list changes elsewhere", async () => {
    await storageConfig.savedMedications.setValue([naproxen]);
    await addMedicationControls();
    await storageConfig.savedMedications.setValue([baclofen, naproxen]);
    await vi.waitFor(() =>
      [1, 2, 3, 4].forEach((n) => expect(select(n).options).toHaveLength(3))
    );
  });

  it("hides the menus while nothing is saved", async () => {
    await addMedicationControls();
    expect(select(1).hidden).toBe(true);
    expect(saveButton(1).hidden).toBe(false);
  });

  it("adds unnamed controls, once", async () => {
    await addMedicationControls();
    await addMedicationControls();
    expect(
      document.querySelectorAll("[id^=wsib-faster-med-select-]")
    ).toHaveLength(4);
    expect(
      document.querySelectorAll("[id^=wsib-faster-med-save-]")
    ).toHaveLength(4);
    document
      .querySelectorAll("[id^=wsib-faster-med-]")
      .forEach((el) => expect(el.hasAttribute("name")).toBe(false));
  });
});
