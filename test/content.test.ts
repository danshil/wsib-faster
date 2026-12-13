/**
 * Behaviour tests for the content-script features, run against the anonymized
 * portal pages in test/fixtures/portal.
 */
import { storage } from "wxt/utils/storage";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { adjustDateField } from "@/features/date-shortcuts";
import { changeCountrySelections } from "@/features/country-order";
import { clickDiscussedRTWRadioButtons } from "@/features/discussed-rtw";
import { clickRadioButton } from "@/features/functional-abilities";
import { doubleNavigation } from "@/features/double-navigation";
import { fixBackButton } from "@/features/back-button";
import { fixTextboxes } from "@/features/textboxes";
import { notifyIfInvalidCharacters } from "@/features/invalid-characters";
import {
  selectTheCreateButton,
  storeTheCreateOrEditView,
} from "@/features/create-form";
import { selectUserAction } from "@/features/select-action";
import { functionalAbilities } from "@/portal/fields";
import { loadPage } from "./portal";

const $ = <T extends Element = HTMLElement>(sel: string) =>
  document.querySelector<T>(sel)!;
const field = <T extends Element = HTMLInputElement>(name: string) =>
  $<T>(`[name="dataElements(${name})"]`);

const mmddyyyy = (d: Date) =>
  d.toLocaleDateString("en-us", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

beforeEach(() => {
  fakeBrowser.reset();
});

describe("fixTextboxes", () => {
  it("sizes every text input to its maxlength (Form 8, Worker Details)", () => {
    loadPage("form8WorkerDetails");
    // The portal draws these far wider than they accept.
    expect(field("street").size).toBe(110);
    expect(field("initName").size).toBe(35);

    fixTextboxes();

    expect(field("street").size).toBe(32); // maxlength 30
    expect(field("initName").size).toBe(3); // maxlength 1
    for (const input of document.querySelectorAll<HTMLInputElement>(
      'input[type="text"][maxlength]'
    )) {
      expect(input.size, input.name).toBeLessThanOrEqual(input.maxLength + 2);
    }
  });

  it("never widens an input that is already narrow", () => {
    loadPage("formSearch");
    const claim = $<HTMLInputElement>('input[name="claimNumber"]'); // maxlength 8, size 10
    fixTextboxes();
    expect(claim.size).toBe(10);
  });

  it("limits the clinical free-text areas and adds live counters", () => {
    loadPage("form8Clinical");
    fixTextboxes();

    const story = field<HTMLTextAreaElement>("understandingDesc");
    const diagnosis = field<HTMLTextAreaElement>("diagnosis");
    expect(story.maxLength).toBe(121);
    expect(diagnosis.maxLength).toBe(56);
    expect(story.nextElementSibling?.textContent).toBe("0 / 121");

    diagnosis.value = "Lumbar strain";
    diagnosis.dispatchEvent(new Event("input"));
    expect(diagnosis.nextElementSibling?.textContent).toBe("13 / 56");
  });

  it("limits the treatment plan on Treatment and RTW", () => {
    loadPage("form8TreatmentAndRtw");
    fixTextboxes();
    expect(field<HTMLTextAreaElement>("treatmentPlanDetails").maxLength).toBe(
      91
    );
  });
});

describe("adjustDateField", () => {
  it("adds TODAY and YESTERDAY to the service date", () => {
    loadPage("form8HealthProfessional");
    adjustDateField("serviceDate");

    const date = $<HTMLInputElement>("#serviceDate");
    expect(date.placeholder).toBe("MM/DD/YYYY");
    const [today, yesterday] = [
      date.nextElementSibling as HTMLButtonElement,
      date.nextElementSibling?.nextElementSibling as HTMLButtonElement,
    ];
    expect(today.textContent).toBe("TODAY");
    expect(yesterday.textContent).toBe("YESTERDAY");

    expect(today.className).toBe("button button_hover");

    const events: string[] = [];
    date.addEventListener("keyup", () => events.push("keyup"));
    date.addEventListener("change", () => events.push("change"));
    today.click();
    expect(date.value).toBe(mmddyyyy(new Date()));
    expect(events).toEqual(["keyup", "change"]);
  });

  it("adds shortcuts to the FAF 'date discussed' field", () => {
    loadPage("fafWorkerDetails");
    adjustDateField("discussionDT");
    const date = $<HTMLInputElement>("#discussionDT");
    expect(date.nextElementSibling?.textContent).toBe("TODAY");
    expect(date.nextElementSibling?.nextElementSibling?.textContent).toBe(
      "TOMORROW"
    );
  });

  it("offers TOMORROW (not YESTERDAY) for the next appointment", () => {
    loadPage("form8TreatmentAndRtw");
    adjustDateField("nextAppointmentDT");
    const date = $<HTMLInputElement>("#nextAppointmentDT");
    const second = date.nextElementSibling
      ?.nextElementSibling as HTMLButtonElement;
    expect(second.textContent).toBe("TOMORROW");

    second.click();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(date.value).toBe(mmddyyyy(tomorrow));
  });

  it("only sets a placeholder on date of birth", () => {
    loadPage("form8WorkerDetails");
    adjustDateField("dateOfBirth");
    const dob = $<HTMLInputElement>("#dateOfBirth");
    expect(dob.placeholder).toBe("MM/DD/YYYY");
    expect(dob.nextElementSibling?.tagName).not.toBe("BUTTON");
  });
});

describe("changeCountrySelections", () => {
  it.each(["workerCountrySelectId", "employerCountrySelectId"])(
    "puts Canada then USA first in #%s (FAF Worker Details)",
    (id) => {
      loadPage("fafWorkerDetails");
      changeCountrySelections(id);
      const values = [...$<HTMLSelectElement>(`#${id}`).options].map(
        (o) => o.value
      );
      expect(values.slice(1, 3)).toEqual(["CAN", "USA"]);
    }
  );
});

describe("functional abilities (Form 8, Treatment and RTW)", () => {
  it("ticks 'Able to' when neither box is ticked", () => {
    loadPage("form8TreatmentAndRtw");
    functionalAbilities.forEach(clickRadioButton);
    for (const s of functionalAbilities) {
      expect(field(`ability${s}AbleTo`).checked, s).toBe(true);
      expect(field(`ability${s}UnableTo`).checked, s).toBe(false);
    }
  });

  it("leaves an ability alone once the clinician has answered it", () => {
    loadPage("form8TreatmentAndRtw");
    field("abilityLiftUnableTo").checked = true;
    clickRadioButton("Lift");
    expect(field("abilityLiftAbleTo").checked).toBe(false);
  });

  it("answers 'Discussed RTW' with Yes only if unanswered", () => {
    loadPage("form8TreatmentAndRtw");
    clickDiscussedRTWRadioButtons();
    expect(
      $<HTMLInputElement>(
        'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_yes"]'
      ).checked
    ).toBe(true);
  });
});

describe("doubleNavigation", () => {
  it("copies the footer buttons above the form", () => {
    loadPage("form8WorkerDetails");
    const before = document.querySelectorAll('input[name="nextButton"]').length;
    doubleNavigation("#footerUp", "#footerDown");
    expect(document.querySelectorAll('input[name="nextButton"]').length).toBe(
      before * 2
    );
  });
});

describe("notifyIfInvalidCharacters", () => {
  it("flags <, > and & while typing", () => {
    loadPage("form8Clinical");
    notifyIfInvalidCharacters();
    const occupation = field("occupation");

    occupation.value = "Nurse & PSW";
    occupation.dispatchEvent(new Event("input"));
    expect(occupation.validationMessage).toMatch(/not allowed/);

    occupation.value = "Nurse and PSW";
    occupation.dispatchEvent(new Event("input"));
    expect(occupation.validationMessage).toBe("");
  });
});

describe("create-a-new-form workflow", () => {
  it("selects 'Create a new Form' on the entry page", () => {
    loadPage("entry");
    selectUserAction();
    expect($<HTMLSelectElement>("#userAction").value).toBe("create");
  });

  it("remembers 'create' and clicks Create on the search page", async () => {
    loadPage("entry");
    await storeTheCreateOrEditView();
    selectUserAction(); // fires the change event the listener waits for
    await vi.waitFor(async () =>
      expect(await storage.getItem("session:createNewTelusForm")).toBe(true)
    );

    loadPage("formSearch");
    const create = $<HTMLInputElement>('input[name="createViewButton"]');
    const clicked = vi.fn();
    create.addEventListener("click", clicked);

    await selectTheCreateButton();
    expect(clicked).toHaveBeenCalledOnce();
    expect(await storage.getItem("session:createNewTelusForm")).toBeNull();
  });

  it("does not click Create when the user did not choose 'create'", async () => {
    loadPage("formSearch");
    const clicked = vi.fn();
    $('input[name="createViewButton"]').addEventListener("click", clicked);
    await selectTheCreateButton();
    expect(clicked).not.toHaveBeenCalled();
  });
});

describe("fixBackButton", () => {
  it("is obsolete: BACK already points at the provider portal", () => {
    loadPage("selectProfile");
    const link = $<HTMLAnchorElement>('a:has(> input[value="BACK"])');
    expect(link.href).toBe("https://providerportal.telushealth.com/wsib");
    fixBackButton();
    expect(link.href).toBe("https://providerportal.telushealth.com/wsib");
  });
});
