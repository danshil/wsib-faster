/** Saved medications: the stored shape and list rules (shared/medications.ts). */
import { describe, it, expect, beforeEach } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { MedicationSchema } from "@/shared/schemas";
import {
  addMedication,
  checkMedication,
  replaceMedication,
  medicationFields,
  medicationKey,
  medicationLabel,
  sameMedication,
  type Medication,
} from "@/shared/medications";
import { storageConfig } from "@/shared/storage";

const naproxen: Medication = {
  medication: "Naproxen",
  dose: "500mg",
  frequency: "BID",
  duration: "14 days",
};

describe("medicationLabel", () => {
  it("joins the four parts", () => {
    expect(medicationLabel(naproxen)).toBe("Naproxen · 500mg · BID · 14 days");
  });

  it("leaves out empty parts", () => {
    expect(
      medicationLabel({
        medication: "Tetanus",
        dose: "",
        frequency: "Once",
        duration: "",
      })
    ).toBe("Tetanus · Once");
  });
});

describe("MedicationSchema", () => {
  const ok = (m: Partial<Medication>) =>
    MedicationSchema.safeParse({ ...naproxen, ...m }).success;

  it("needs a medication", () => {
    expect(ok({ medication: "" })).toBe(false);
    expect(ok({ medication: "   " })).toBe(false);
  });

  it("keeps to the portal's box sizes", () => {
    expect(ok({ medication: "x".repeat(20) })).toBe(true);
    expect(ok({ medication: "x".repeat(21) })).toBe(false);
    expect(ok({ dose: "x".repeat(6) })).toBe(true);
    expect(ok({ dose: "x".repeat(7) })).toBe(false);
    expect(ok({ frequency: "x".repeat(7) })).toBe(true);
    expect(ok({ frequency: "x".repeat(8) })).toBe(false);
    expect(ok({ duration: "x".repeat(7) })).toBe(true);
    expect(ok({ duration: "x".repeat(8) })).toBe(false);
  });

  it("trims spaces", () => {
    expect(
      MedicationSchema.parse({ ...naproxen, medication: "  Baclofen " })
        .medication
    ).toBe("Baclofen");
  });

  it("matches the four portal fields in table order", () => {
    expect(medicationFields.map((f) => [f.portal, f.max])).toEqual([
      ["prescribedMedication", 20],
      ["prescribedDose", 6],
      ["prescribedFrequency", 7],
      ["prescribedDuration", 7],
    ]);
  });
});

describe("checkMedication", () => {
  it("agrees with MedicationSchema", () => {
    const cases: Partial<Medication>[] = [
      {},
      { medication: "" },
      { medication: " x " },
      { medication: "x".repeat(21) },
      { dose: "x".repeat(7) },
      { frequency: "x".repeat(8) },
      { duration: "x".repeat(8) },
    ];
    for (const c of cases) {
      const input = { ...naproxen, ...c };
      const schema = MedicationSchema.safeParse(input);
      const checked = checkMedication(input);
      expect(checked.problem).toBe(schema.error?.issues[0]?.message);
      expect(checked.medication).toEqual(schema.data);
    }
  });
});

describe("addMedication", () => {
  it("adds a new entry", () => {
    expect(addMedication([], naproxen)).toEqual({
      list: [naproxen],
      added: true,
    });
  });

  it("does not duplicate one differing only in case or spaces", () => {
    const again = { ...naproxen, medication: "NAPROXEN ", dose: " 500MG" };
    expect(sameMedication(naproxen, again)).toBe(true);
    const result = addMedication([naproxen], again);
    expect(result.added).toBe(false);
    expect(result.list).toHaveLength(1);
    expect(result.list[0]?.medication).toBe("NAPROXEN");
  });

  it("keeps two regimens of one drug, sorted by label", () => {
    const lower = { ...naproxen, dose: "375mg" };
    const acet = { ...naproxen, medication: "Acetaminophen", dose: "1g" };
    const { list } = addMedication(addMedication([naproxen], lower).list, acet);
    expect(list.map(medicationLabel)).toEqual([
      "Acetaminophen · 1g · BID · 14 days",
      "Naproxen · 375mg · BID · 14 days",
      "Naproxen · 500mg · BID · 14 days",
    ]);
  });
});

describe("spaces inside a value", () => {
  it("treats doubled spaces as one", () => {
    expect(
      sameMedication(naproxen, { ...naproxen, duration: "14  days" })
    ).toBe(true);
  });
});

describe("medicationKey", () => {
  it("tells apart entries whose labels look the same", () => {
    const a = { medication: "A", dose: "", frequency: "BID", duration: "" };
    const b = { medication: "A", dose: "BID", frequency: "", duration: "" };
    expect(medicationLabel(a)).toBe(medicationLabel(b));
    expect(medicationKey(a)).not.toBe(medicationKey(b));
  });
});

describe("replaceMedication", () => {
  const baclofen = { ...naproxen, medication: "Baclofen", dose: "10mg" };

  it("swaps an entry for its edited version", () => {
    const edited = { ...naproxen, duration: "7 days" };
    expect(replaceMedication([baclofen, naproxen], naproxen, edited)).toEqual([
      baclofen,
      edited,
    ]);
  });

  it("merges an edit that matches another entry", () => {
    expect(
      replaceMedication([baclofen, naproxen], naproxen, {
        ...baclofen,
        medication: "baclofen",
      })
    ).toHaveLength(1);
  });
});

describe("savedMedications storage", () => {
  beforeEach(() => fakeBrowser.reset());

  it("starts empty", async () => {
    expect(await storageConfig.savedMedications.getValue()).toEqual([]);
  });
});
