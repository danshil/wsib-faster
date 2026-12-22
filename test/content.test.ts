/**
 * Behaviour tests for the content-script features, run against the anonymized
 * portal pages in test/fixtures/portal.
 */
import { storage } from "wxt/utils/storage";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { adjustDateField } from "@/features/date-shortcuts";
import { changeCountrySelections } from "@/features/country-order";
import { clickDiscussedRTWRadioButtons } from "@/features/discussed-rtw";
import {
  addAbleToAllButton,
  selectAbleToForAll,
} from "@/features/functional-abilities";
import { doubleNavigation } from "@/features/double-navigation";
import { expandWorkingArea } from "@/features/expand-working-area";
import { addSignButton, workerName } from "@/features/worker-signature";
import { storageConfig } from "@/shared/storage";
import { fixTextboxes } from "@/features/textboxes";
import { notifyIfInvalidCharacters } from "@/features/invalid-characters";
import {
  selectServiceLocation,
  selectUserAction,
} from "@/features/select-action";
import { functionalAbilities, hasEditableField } from "@/portal/fields";
import { runFeatures } from "@/features";
import disclaimer from "@/features/disclaimer";
import type { ContentScriptContext } from "wxt/utils/content-script-context";
import { shortcutLabel } from "@/features/shortcut-titles";
import { loadPage, makeReadOnly } from "./portal";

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
    expect(story.maxLength).toBe(120);
    expect(diagnosis.maxLength).toBe(55);
    expect(story.nextElementSibling?.textContent).toBe("0 / 120");

    diagnosis.value = "Lumbar strain";
    diagnosis.dispatchEvent(new Event("input"));
    expect(diagnosis.nextElementSibling?.textContent).toBe("13 / 55");
  });

  it("limits the treatment plan on Treatment and RTW", () => {
    loadPage("form8TreatmentAndRtw");
    fixTextboxes();
    expect(field<HTMLTextAreaElement>("treatmentPlanDetails").maxLength).toBe(
      90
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
  const ableToAll = () => $<HTMLButtonElement>("#wsib-faster-able-to-all");

  it("adds a button and ticks nothing until it is clicked", () => {
    loadPage("form8TreatmentAndRtw");
    addAbleToAllButton();
    addAbleToAllButton(); // running twice must not add a second button
    expect(document.querySelectorAll("#wsib-faster-able-to-all")).toHaveLength(
      1
    );
    for (const s of functionalAbilities) {
      expect(field(`ability${s}AbleTo`).checked, s).toBe(false);
    }
  });

  it("ticks 'Able to' for every ability, replacing 'Not able to'", () => {
    loadPage("form8TreatmentAndRtw");
    addAbleToAllButton();
    field("abilityLiftUnableTo").checked = true;
    const clicks = vi.fn();
    field("abilityLiftUnableTo").addEventListener("click", clicks);

    ableToAll().click();

    for (const s of functionalAbilities) {
      expect(field(`ability${s}AbleTo`).checked, s).toBe(true);
      expect(field(`ability${s}UnableTo`).checked, s).toBe(false);
    }
    expect(clicks).toHaveBeenCalledOnce(); // unticked by a real click
  });

  it("skips abilities the portal has disabled", () => {
    loadPage("form8TreatmentAndRtw");
    field("abilityWalkAbleTo").disabled = true;
    selectAbleToForAll();
    expect(field("abilityWalkAbleTo").checked).toBe(false);
    expect(field("abilityLiftAbleTo").checked).toBe(true);
  });

  it("answers the FAF's 'discussed Return To Work' with Yes", () => {
    loadPage("fafWorkerDetails");
    clickDiscussedRTWRadioButtons();
    expect(
      $<HTMLInputElement>(
        'input[name="dataElements(rtwDiscussion)"][value="Y"]'
      ).checked
    ).toBe(true);
  });

  it("fires focus on the FAF's Yes, so the portal hides the 'If no, when' date", () => {
    // The FAF's radios run toggleBox('whenHide', this.value) on focus, not click.
    loadPage("fafWorkerDetails");
    const focused = vi.fn();
    $('input[name="dataElements(rtwDiscussion)"][value="Y"]').addEventListener(
      "focus",
      focused
    );
    clickDiscussedRTWRadioButtons();
    expect(focused).toHaveBeenCalledOnce();
  });

  it("leaves the FAF's question alone once it is answered No", () => {
    loadPage("fafWorkerDetails");
    const no = $<HTMLInputElement>(
      'input[name="dataElements(rtwDiscussion)"][value="N"]'
    );
    no.checked = true;
    clickDiscussedRTWRadioButtons();
    expect(no.checked).toBe(true);
    expect(
      $<HTMLInputElement>(
        'input[name="dataElements(rtwDiscussion)"][value="Y"]'
      ).checked
    ).toBe(false);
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

describe("worker signature", () => {
  function setHeaderName(first: string, last: string) {
    const cells = [...document.querySelectorAll("td.defaulttext_bold")];
    const valueOf = (label: string) =>
      cells.find((c) => c.textContent?.trim() === label)!.nextElementSibling!;
    valueOf("First Name:").textContent = first;
    valueOf("Last Name:").textContent = last;
  }

  it("reads the worker's name from the claim header", () => {
    loadPage("form8TreatmentAndRtw");
    setHeaderName("JANE", "DOE");
    expect(workerName()).toBe("Jane Doe");
  });

  it("adds a Sign button that fills the name only when clicked", () => {
    loadPage("form8TreatmentAndRtw");
    setHeaderName("JANE", "DOE");
    addSignButton();
    expect(field("workerSigned").value).toBe("");
    $<HTMLButtonElement>("#wsib-faster-sign").click();
    expect(field("workerSigned").value).toBe("Jane Doe");
  });

  it("adds no button when the header has no name", () => {
    loadPage("form8TreatmentAndRtw");
    addSignButton();
    expect(document.getElementById("wsib-faster-sign")).toBeNull();
  });
});

describe("doubleNavigation", () => {
  it("copies the footer buttons above the form", () => {
    loadPage("form8WorkerDetails");
    const before = document.querySelectorAll('input[name="nextButton"]').length;
    doubleNavigation("#footerUp", "footerDown");
    expect(document.querySelectorAll('input[name="nextButton"]').length).toBe(
      before * 2
    );
  });

  it("leaves the portal's ids on its own buttons", () => {
    loadPage("form8HealthProfessional");
    const original = document.getElementById("saveButton")!;
    doubleNavigation("#footerUp", "footerDown");

    expect(document.getElementById("saveButton")).toBe(original);
    const copy = document.getElementById("wsib-faster-top-saveButton")!;
    expect(copy).not.toBeNull();
    expect(
      copy.compareDocumentPosition(original) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(document.getElementById("footerDown")?.contains(copy)).toBe(true);
    // Still works like the original: same shortcut key.
    expect(copy.accessKey).toBe(original.accessKey);
  });

  it("disables the top copy when the portal disables its button", async () => {
    loadPage("form8HealthProfessional");
    doubleNavigation("#footerUp", "footerDown");
    const original = document.getElementById("saveButton") as HTMLButtonElement;
    const copy = document.getElementById(
      "wsib-faster-top-saveButton"
    ) as HTMLButtonElement;

    // What the portal's disableButtons() does while it saves.
    original.disabled = true;
    await vi.waitFor(() => expect(copy.disabled).toBe(true));
    original.disabled = false;
    await vi.waitFor(() => expect(copy.disabled).toBe(false));
  });
});

describe("shortcut titles", () => {
  it("names Chrome's access-key shortcut for the platform", () => {
    expect(shortcutLabel("s", true)).toBe("Control + Option + S");
    expect(shortcutLabel("s", false)).toBe("Alt + S");
  });
});

describe("notifyIfInvalidCharacters", () => {
  /** Puts `typed` in a field, as typing or pasting its last part would. */
  function enter(
    field: HTMLInputElement | HTMLTextAreaElement,
    typed: string,
    caret = typed.length
  ) {
    field.value = typed;
    field.setSelectionRange(caret, caret);
    field.dispatchEvent(new Event("input"));
  }
  /** Whether the browser may add a typed space at the caret. */
  const spaceAllowed = (field: HTMLInputElement) =>
    field.dispatchEvent(
      new InputEvent("beforeinput", { data: " ", cancelable: true })
    );
  function occupation() {
    loadPage("form8Clinical");
    notifyIfInvalidCharacters();
    return field("occupation");
  }

  it("flags < and > while typing", () => {
    const box = occupation();
    enter(box, "Nurse <");
    expect(box.validationMessage).toMatch(/not allowed/);
    expect(box.style.backgroundColor).toBe("pink");

    enter(box, "Nurse");
    expect(box.validationMessage).toBe("");
    // The highlight is removed, not replaced with white.
    expect(box.style.backgroundColor).toBe("");
  });

  it.each([
    ["Nurse & PSW", "Nurse and PSW"],
    ["Nurse &PSW", "Nurse and PSW"],
    ["R&R", "R and R"],
    ["A & B & C", "A and B and C"],
    ["& PSW", "and PSW"],
    ["Nurse and PSW", "Nurse and PSW"],
  ])("changes %j to %j", (typed, expected) => {
    const box = occupation();
    enter(box, typed);
    expect(box.value).toBe(expected);
    expect(box.validationMessage).toBe("");
    expect(box.style.backgroundColor).toBe("");
  });

  it("adds one space after it, even if the user types one too", () => {
    const box = occupation();
    enter(box, "Nurse &");
    expect(box.value).toBe("Nurse and ");
    expect(spaceAllowed(box)).toBe(false);
    expect(spaceAllowed(box)).toBe(true);
  });

  it("keeps the caret in place in the middle of the text", () => {
    const box = occupation();
    enter(box, "Nurse & PSW", "Nurse &".length);
    expect(box.value).toBe("Nurse and PSW");
    expect(box.selectionStart).toBe("Nurse and".length);
    expect(spaceAllowed(box)).toBe(true);
  });

  it("tells the portal and the character counter", () => {
    loadPage("form8Clinical");
    fixTextboxes();
    notifyIfInvalidCharacters();
    const diagnosis = field<HTMLTextAreaElement>("diagnosis");
    const change = vi.fn();
    diagnosis.addEventListener("change", change);
    enter(diagnosis, "R&R");
    expect(change).toHaveBeenCalledOnce();
    expect(diagnosis.nextElementSibling?.textContent).toBe("7 / 55");
  });

  it("only warns when the longer text would not fit", () => {
    const box = occupation();
    box.maxLength = 12;
    enter(box, "Nurse & PSW");
    expect(box.value).toBe("Nurse & PSW");
    expect(box.validationMessage).toMatch(/not allowed/);
    expect(box.style.backgroundColor).toBe("pink");
  });
});

describe("create-a-new-form workflow", () => {
  it("selects 'Create a new Form' on the entry page", () => {
    loadPage("entry");
    selectUserAction();
    expect($<HTMLSelectElement>("#userAction").value).toBe("create");
  });

  it("never clicks the 'Create a new Form' button, even with an old flag set", async () => {
    // Left behind by versions that had "Open new forms directly".
    await storage.setItem("session:createNewTelusForm", true);
    await storage.setItem("local:settings", { fixCreateForm: true });
    loadPage("formSearch");
    const clicked = vi.fn();
    $('input[name="createViewButton"]').addEventListener("click", clicked);

    await runFeatures(await storageConfig.settings.getValue());

    expect(clicked).not.toHaveBeenCalled();
  });
});

describe("disclaimer", () => {
  const ACCEPT = "shellrewrite_disclaimer_legaldisclaimer_button_accept";
  const TEXT = "shellrewrite_disclaimer_legaldisclaimer_label_pagedescription";
  const PORTAL_URL = "https://providerportal.telushealth.com";

  const setUrl = (url: string) =>
    (
      window as unknown as { happyDOM: { setURL(url: string): void } }
    ).happyDOM.setURL(url);
  const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
  const remembered = () => storageConfig.legalContent.getValue();

  /** Adds an element the way the portal's app does, after the page opened. */
  function add(tag: string, id: string, textContent: string) {
    const element = Object.assign(document.createElement(tag), {
      id,
      textContent,
    });
    document.body.append(element);
    return element;
  }
  /** The Accept button; `clicked` counts its clicks. */
  function addButton() {
    const clicked = vi.fn();
    const button = add("button", ACCEPT, "I accept");
    button.addEventListener("click", clicked);
    return { button, clicked };
  }

  /** Moves within the single-page app. */
  let goTo: (path: string) => void = () => {};

  /** Runs the feature on `path`. */
  function open(path: string) {
    setUrl(PORTAL_URL + path);
    document.body.replaceChildren();
    let onChange: (event: { newUrl: URL }) => void = () => {};
    const ctx = {
      addEventListener: (
        _target: unknown,
        _type: string,
        handler: typeof onChange
      ) => (onChange = handler),
    } as unknown as ContentScriptContext;
    disclaimer.run({ ctx });
    goTo = (newPath) => {
      setUrl(PORTAL_URL + newPath);
      onChange({ newUrl: new URL(PORTAL_URL + newPath) });
    };
  }

  let originalUrl: string;
  beforeEach(() => {
    originalUrl = window.location.href;
  });
  afterEach(() => {
    goTo("/home"); // stops looking, so that no test affects the next
    goTo = () => {};
    setUrl(originalUrl);
  });

  it("finds the button and text on the saved page", () => {
    loadPage("disclaimer");
    expect($(`#${ACCEPT}`)).toBeInstanceOf(HTMLButtonElement);
    expect($(`#${TEXT}`).textContent).toContain("PIPEDA");
  });

  it("remembers the text only when Accept is clicked", async () => {
    open("/disclaimer");
    add("p", TEXT, "Terms");
    const { button } = addButton();
    await wait();
    expect(await remembered()).toBe("");
    button.click(); // the user accepts
    await wait();
    expect(await remembered()).toBe("Terms");
  });

  it("accepts text that was accepted before, once", async () => {
    await storageConfig.legalContent.setValue("Terms");
    open("/disclaimer");
    add("p", TEXT, "Terms");
    const { clicked } = addButton();
    add("p", "footer", "More of the page");
    await wait();
    expect(clicked).toHaveBeenCalledOnce();
  });

  it("does not accept changed text", async () => {
    await storageConfig.legalContent.setValue("Terms v1");
    open("/disclaimer");
    add("p", TEXT, "Terms v2");
    const { clicked } = addButton();
    await wait();
    expect(clicked).not.toHaveBeenCalled();
  });

  it("accepts when the page takes more than a second to appear", async () => {
    await storageConfig.legalContent.setValue("Terms");
    open("/disclaimer");
    await wait(1200);
    add("p", TEXT, "Terms");
    const { clicked } = addButton();
    await wait();
    expect(clicked).toHaveBeenCalledOnce();
  });

  it("waits for text that appears after the button", async () => {
    await storageConfig.legalContent.setValue("Terms");
    open("/disclaimer");
    const { clicked } = addButton();
    await wait();
    add("p", TEXT, "Terms");
    await wait();
    expect(clicked).toHaveBeenCalledOnce();
  });

  it("starts looking when the portal moves to the disclaimer", async () => {
    await storageConfig.legalContent.setValue("Terms");
    open("/home");
    goTo("/disclaimer");
    add("p", TEXT, "Terms");
    const { clicked } = addButton();
    await wait();
    expect(clicked).toHaveBeenCalledOnce();
  });

  it("does not look at any other page", async () => {
    const observe = vi.spyOn(MutationObserver.prototype, "observe");
    open("/home");
    goTo("/external/wsib-submit-new-wsib-form");
    expect(observe).not.toHaveBeenCalled();
    goTo("/disclaimer");
    expect(observe).toHaveBeenCalledOnce();
    observe.mockRestore();
  });

  it("stops looking when the user leaves the disclaimer", async () => {
    await storageConfig.legalContent.setValue("Terms");
    open("/disclaimer");
    goTo("/home");
    add("p", TEXT, "Terms");
    const { clicked } = addButton();
    await wait();
    expect(clicked).not.toHaveBeenCalled();
  });

  it("does not run in the frame that holds the WSIB forms", () => {
    const on = (href: string) =>
      disclaimer.appliesTo!(new URL(href) as unknown as Location);
    expect(on("https://hsmportal.telushealth.com/reports/GenericForm.do")).toBe(
      false
    );
    expect(on(`${PORTAL_URL}/disclaimer`)).toBe(true);
  });
});

describe("service location", () => {
  function loadWithTwoLocations() {
    loadPage("selectProfile");
    const select = $<HTMLSelectElement>('select[name="GET_WORK_LOCATION"]');
    select.add(
      Object.assign(document.createElement("option"), {
        value: "1000002",
        textContent: "2 SECOND ST",
      })
    );
    return select;
  }

  it("chooses the location used last time", async () => {
    await storageConfig.lastWorkLocation.setValue("1000002");
    const select = loadWithTwoLocations();
    await selectServiceLocation();
    expect(select.value).toBe("1000002");
  });

  it("remembers the location the user picks", async () => {
    const select = loadWithTwoLocations();
    await selectServiceLocation();
    select.value = "1000002";
    select.dispatchEvent(new Event("change"));
    await vi.waitFor(async () =>
      expect(await storageConfig.lastWorkLocation.getValue()).toBe("1000002")
    );
  });

  it("ignores a saved location the portal no longer offers", async () => {
    await storageConfig.lastWorkLocation.setValue("9999999");
    const select = loadWithTwoLocations();
    await selectServiceLocation();
    expect(select.value).toBe("1000001");
  });
});

/**
 * The Submit Confirmation page, cut down: the form's answers shown again,
 * disabled, in a scrolling area, with CONFIRM SUBMIT below the form. Written
 * by hand, as the only capture of it holds a real form's answers.
 */
function loadSubmitConfirmation() {
  const abilities = functionalAbilities
    .map(
      (s) => `<tr>
        <td><input type="checkbox" name="dataElements(ability${s}AbleTo)" disabled></td>
        <td><input type="checkbox" name="dataElements(ability${s}UnableTo)" disabled></td>
      </tr>`
    )
    .join("");
  document.body.innerHTML = `
    <form name="formsBaseForm">
      <table><tr><td>Form 8 Submit Confirmation</td></tr></table>
      <hr>
      <div id="review" style="overflow-y: scroll; margin-bottom: 40px; height: 75vh; width: 100%;">
        <table><tr>
          <td><span>B. Worker Functional Abilities</span></td>
          <td><table>${abilities}</table></td>
        </tr></table>
      </div>
      <hr>
    </form>
    <div id="bodySection"><button name="confirmButton">CONFIRM SUBMIT</button></div>
    <div id="waitSection" style="display:none"></div>`;
  document.body.style.margin = "8px";
}

describe("expandWorkingArea on the Submit Confirmation page", () => {
  const rect = (top: number, bottom: number) => ({ top, bottom }) as DOMRect;

  beforeEach(() => {
    vi.stubGlobal("innerHeight", 768);
    return () => vi.unstubAllGlobals();
  });

  it("fits the review area to the window, keeping CONFIRM SUBMIT in view", () => {
    loadSubmitConfirmation();
    // jsdom does no layout: say where things are drawn.
    $("#review").getBoundingClientRect = () => rect(60, 660);
    $("form").getBoundingClientRect = () => rect(8, 702);
    $("#bodySection").getBoundingClientRect = () => rect(702, 740);
    $("#waitSection").getBoundingClientRect = () => rect(0, 0);

    expandWorkingArea();

    // 768 px window less 60 px above, 80 px below (margin, rule, buttons)
    // and the body's 8 px margin.
    expect($("#review").style.height).toBe("620px");
  });

  it("measures again when the window is resized", () => {
    loadSubmitConfirmation();
    expandWorkingArea();
    $("#review").getBoundingClientRect = () => rect(100, 500);
    $("#bodySection").getBoundingClientRect = () => rect(500, 600);
    window.dispatchEvent(new Event("resize"));
    expect($("#review").style.height).toBe("560px");
  });

  it("never makes it shorter than 200 px", () => {
    loadSubmitConfirmation();
    vi.stubGlobal("innerHeight", 300);
    $("#review").getBoundingClientRect = () => rect(60, 660);
    $("#bodySection").getBoundingClientRect = () => rect(702, 740);
    expandWorkingArea();
    expect($("#review").style.height).toBe("200px");
  });

  it("never makes it shorter than 200 px", () => {
    loadSubmitConfirmation();
    vi.stubGlobal("innerHeight", 300);
    $("#review").getBoundingClientRect = () => rect(60, 660);
    $("#bodySection").getBoundingClientRect = () => rect(702, 740);
    expandWorkingArea();
    expect($("#review").style.height).toBe("200px");
  });
});

describe("runFeatures on pages shown read-only", () => {
  const formPages = [
    "form8WorkerDetails",
    "form8HealthProfessional",
    "form8Clinical",
    "form8TreatmentAndRtw",
    "fafWorkerDetails",
    "fafHealthProfessional",
    "fafTreatmentAndRtw",
  ] as const;

  /** What WSIB Faster adds to a form it may edit. */
  const additions = () => ({
    controls: document.querySelectorAll(
      "#wsib-faster-able-to-all, [id^=wsib-faster-med-], #wsib-faster-profile-picker, #wsib-faster-sign"
    ).length,
    counters: document.querySelectorAll("textarea + .smalltext").length,
    dateButtons: [...document.querySelectorAll("button")].filter((b) =>
      ["TODAY", "YESTERDAY", "TOMORROW"].includes(b.textContent ?? "")
    ).length,
  });

  it.each(formPages)(
    "adds nothing to %s when every field is disabled",
    async (page) => {
      loadPage(page);
      makeReadOnly();
      const values = [
        ...document.querySelectorAll("input, select, textarea"),
      ].map((f) => (f as HTMLInputElement).value);

      await runFeatures(await storageConfig.settings.getValue());

      expect(additions()).toEqual({ controls: 0, counters: 0, dateButtons: 0 });
      expect(
        [...document.querySelectorAll("input, select, textarea")].map(
          (f) => (f as HTMLInputElement).value
        )
      ).toEqual(values);
    }
  );

  it("adds nothing to the Submit Confirmation page", async () => {
    loadSubmitConfirmation();
    await runFeatures(await storageConfig.settings.getValue());
    expect(additions().controls).toBe(0);
  });

  it("still adds its controls to a form that can be edited", async () => {
    loadPage("form8TreatmentAndRtw");
    await runFeatures(await storageConfig.settings.getValue());
    expect(additions().controls).toBeGreaterThan(0);
  });
});

describe("runFeatures on the search pages", () => {
  const claimNumber = () => $<HTMLInputElement>('input[name="claimNumber"]');
  const formType = () => $<HTMLSelectElement>('select[name="formType"]');

  it("fills in the defaults and checks the text on the search page", async () => {
    loadPage("formSearch");
    formType().value = "";
    await runFeatures(await storageConfig.settings.getValue());
    expect(claimNumber().value).toBe("NOCLAIM");
    expect(formType().value).toBe("Form8");

    claimNumber().value = "A<B";
    claimNumber().dispatchEvent(new Event("input"));
    expect(claimNumber().style.backgroundColor).toBe("pink");
  });

  it.each(["formSearchResults", "formSearchResultsCreate"] as const)(
    "treats %s, where both fields are disabled, as read-only",
    (page) => {
      loadPage(page);
      expect(hasEditableField()).toBe(false);
    }
  );
});
