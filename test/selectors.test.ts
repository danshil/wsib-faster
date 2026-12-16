/**
 * Selector-drift tests.
 *
 * Every element the extension looks for must exist somewhere in the captured
 * portal. If TELUS renames a field, re-capture the page (see
 * test/fixtures/portal/README.md) and these tests will say which feature broke.
 */
import { describe, it, expect } from "vitest";
import {
  countrySelectIds,
  dateFieldIds,
  defaultFieldValues,
  functionalAbilities,
} from "@/portal/fields";
import { DesignationOptions } from "@/shared/types";
import { parseAllPages, parsePage, type PageName } from "./portal";

const all = parseAllPages();

function pagesMatching(selector: string): PageName[] {
  return (Object.keys(all) as PageName[]).filter(
    (n) => all[n].querySelector(selector) !== null
  );
}

describe("date shortcut fields", () => {
  it.each(dateFieldIds)("#%s exists on some page", (id) => {
    expect(pagesMatching(`input#${id}`)).not.toEqual([]);
  });
});

describe("country selects (Canada/USA moved to top)", () => {
  it.each(countrySelectIds)(
    "select#%s exists and has CAN and USA options",
    (id) => {
      const found = pagesMatching(`select#${id}`);
      expect(found).not.toEqual([]);
      for (const page of found) {
        const select = all[page].querySelector(`select#${id}`)!;
        expect(select.querySelector('option[value="CAN"]')).not.toBeNull();
        expect(select.querySelector('option[value="USA"]')).not.toBeNull();
      }
    }
  );
});

describe("functional-ability checkboxes (Form 8, Treatment and RTW)", () => {
  const doc = parsePage("form8TreatmentAndRtw");
  it.each(functionalAbilities)("ability%s has Able/Unable checkboxes", (s) => {
    for (const suffix of ["AbleTo", "UnableTo"]) {
      expect(
        doc.querySelector(
          `input[type="checkbox"][name="dataElements(ability${s}${suffix})"]`
        )
      ).not.toBeNull();
    }
  });

  it("'Discussed RTW' radio buttons exist", () => {
    for (const v of ["rtwDiscuss_yes", "rtwDiscuss_no"]) {
      expect(
        doc.querySelector(
          `input[name="dataElements(rtwDiscuss)"][value="${v}"]`
        )
      ).not.toBeNull();
    }
  });
});

describe("FAF 'discussed Return To Work' (Worker Details)", () => {
  it("radio buttons exist", () => {
    const doc = parsePage("fafWorkerDetails");
    for (const v of ["Y", "N"]) {
      expect(
        doc.querySelector(
          `input[name="dataElements(rtwDiscussion)"][value="${v}"]`
        )
      ).not.toBeNull();
    }
  });
});

describe("sensible default values", () => {
  it.each(defaultFieldValues)(
    "[name=%s] exists and accepts %s",
    (name, value) => {
      const found = pagesMatching(`[name="${name}"]`);
      expect(found).not.toEqual([]);
      for (const page of found) {
        const field = all[page].querySelector(`[name="${name}"]`)!;
        if (field instanceof HTMLSelectElement) {
          const realOptions = [...field.options].filter((o) => o.value);
          if (realOptions.length === 0) {
            // Province lists are refilled by the portal's triggerProvinceChange
            // when a country is chosen (see addPortalProvinceScript and
            // test/regions.test.ts); these pages were saved before that ran.
            // Only provinces should behave like this.
            expect(name).toMatch(/Province\)$|province\)$/);
            continue;
          }
          expect(
            field.querySelector(`option[value="${value}"]`),
            `${page}: <select name="${name}"> has no option "${value}"`
          ).not.toBeNull();
        } else if (field instanceof HTMLInputElement && field.maxLength > 0) {
          expect(value.length).toBeLessThanOrEqual(field.maxLength);
        }
      }
    }
  );
});

describe("provider/location auto-fill targets", () => {
  // Field-name suffixes written by entrypoints/storageFields.content.ts
  const form8 = [
    "invoiceNum",
    "HSTRegistrationNumber",
    "provStreet",
    "provCity",
    "provCountryCode",
    "provProvince",
    "provPostalCode",
    "provPhoneNumber",
    "provFaxNumber",
    "standardDesignation",
    "providerSignature",
  ];
  const faf = [
    "invoiceNum",
    "designation",
    "designationOther",
    "providerSignature",
    "providerStreet",
    "providerCity",
    "providerCountryCode",
    "providerProvince",
    "providerPostalCode",
    "providerPhone",
    "providerFax",
  ];

  it.each(form8)("Form 8 has dataElements(%s)", (suffix) => {
    expect(pagesMatching(`[name="dataElements(${suffix})"]`)).not.toEqual([]);
  });

  it.each(faf)("FAF has dataElements(%s)", (suffix) => {
    const fafPages = ["fafHealthProfessional"] as const;
    expect(
      fafPages.some((p) =>
        all[p].querySelector(`[name="dataElements(${suffix})"]`)
      )
    ).toBe(true);
  });

  const designations = Object.keys(DesignationOptions).filter(
    (d) => d !== "Other" // the portal has no "Other" option; it uses designationOther
  );

  it.each(designations)("designation %s exists in both forms' selects", (d) => {
    expect(
      parsePage("form8TreatmentAndRtw").querySelector(
        `select[name="dataElements(standardDesignation)"] option[value="standardDesignation_${d}"]`
      )
    ).not.toBeNull();
    expect(
      parsePage("fafHealthProfessional").querySelector(
        `select[name="dataElements(designation)"] option[value="designation_${d}"]`
      )
    ).not.toBeNull();
  });
});

describe("navigation and workflow elements", () => {
  it("entry page has the 'What would you like to do?' select with 'create'", () => {
    const doc = parsePage("entry");
    expect(
      doc.querySelector('select#userAction option[value="create"]')
    ).not.toBeNull();
  });

  it("select-profile page has the service location select", () => {
    expect(
      parsePage("selectProfile").querySelector(
        'select[name="GET_WORK_LOCATION"]'
      )
    ).not.toBeNull();
  });

  it("search page has the 'Create a new Form' button", () => {
    expect(
      parsePage("formSearch").querySelector(
        'input[name="createViewButton"][type="button"]'
      )
    ).not.toBeNull();
  });

  it("every form page has #footerUp (expand area / double navigation)", () => {
    for (const p of [
      "form8WorkerDetails",
      "form8HealthProfessional",
      "form8Clinical",
      "form8TreatmentAndRtw",
      "form8Instructions",
      "fafWorkerDetails",
      "fafHealthProfessional",
      "fafTreatmentAndRtw",
      "fafInstructions",
    ] as const) {
      expect(all[p].getElementById("footerUp"), p).not.toBeNull();
    }
  });

  it("free-text areas with known limits exist", () => {
    for (const name of [
      "understandingDesc",
      "diagnosis",
      "treatmentPlanDetails",
    ]) {
      expect(
        pagesMatching(`textarea[name="dataElements(${name})"]`)
      ).not.toEqual([]);
    }
  });

  it("disclaimer page has the accept button and the legal text", () => {
    const doc = parsePage("disclaimer");
    expect(
      doc.getElementById(
        "shellrewrite_disclaimer_legaldisclaimer_button_accept"
      )
    ).toBeInstanceOf(HTMLButtonElement);
    expect(
      doc.getElementById(
        "shellrewrite_disclaimer_legaldisclaimer_label_pagedescription"
      )?.textContent
    ).toMatch(/PIPEDA/);
  });
});
