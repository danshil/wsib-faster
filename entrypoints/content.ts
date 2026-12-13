import "typed-query-selector";
import {
  sensibleDefaultFieldValues,
  countrySelectionFields,
  radioButtonFields,
  dateFields,
  storageConfig,
} from "@/assets/config";

export default defineContentScript({
  matches: ["https://*.telushealth.com/*"],
  allFrames: true,
  async main() {
    console.log(
      import.meta.env.DEV
        ? "💊 WSIB faster is in development"
        : "💊 WSIB faster is running"
    );

    const settings = await storageConfig.settings.getValue();

    if (settings.fixTextboxes) fixTextboxes();

    if (settings.expandWorkingArea) expandWorkingArea();
    if (settings.doubleNavigation) {
      doubleNavigation("#footerUp", "#footerDown");
      doubleNavigation("body > form > div > table:nth-child(3)");
    }
    if (settings.notifyIfInvalidCharacters) notifyIfInvalidCharacters();
    if (settings.autoClickRadioButtons)
      radioButtonFields.forEach(clickRadioButton);
    if (settings.discussedRTW) clickDiscussedRTWRadioButtons();
    if (settings.countrySelection)
      countrySelectionFields.forEach(changeCountrySelections);
    if (settings.dateSelection) dateFields.forEach(adjustDateField);
    if (settings.autoFillValues)
      sensibleDefaultFieldValues.forEach((value) => autoFill(...value, false));
    if (settings.fixBackButton) fixBackButton();
    if (settings.shortcutsTitle) addTitleForShortcutsToAccessKeys();
    if (settings.fixCreateForm) {
      storeTheCreateOrEditView();
      selectTheCreateButton();
    }
    if (settings.selectAction) {
      selectUserAction();
      selectServiceLocation();
    }
  },
});

// --- DOM Manipulation Functions ---

/**
 * Expands the working area of the page by removing height restrictions.
 */
export function expandWorkingArea() {
  const el =
    document.getElementById("footerUp")?.previousElementSibling
      ?.firstElementChild;
  if (el) {
    el.removeAttribute("style");
    const body = document.querySelector("body");
    if (body) body.style.paddingBottom = "0px";
    return;
  }
  const submiteEl = document.querySelector('form[name="formsBaseForm"] > div');
  if (submiteEl) {
    submiteEl.style.height = "75vh";
    return;
  }
}

/**
 * Duplicates the navigation element on the page.
 * @param selector - The CSS selector for the navigation element to duplicate.
 * @param newSelector - The new ID for the duplicated navigation element.
 */
export function doubleNavigation(selector: string, newSelector?: string) {
  const lowerNavigation = selector.startsWith("#")
    ? document.getElementById(selector.substring(1))
    : document.querySelector(selector);
  if (!lowerNavigation) return;

  const parent = lowerNavigation?.parentElement;

  if (!parent) return;

  const upperNavigation = lowerNavigation.cloneNode(
    true
  ) as typeof lowerNavigation;

  if (newSelector) {
    upperNavigation.setAttribute("id", newSelector);
  }

  if (selector === "#footerUp") {
    const prevSibling = lowerNavigation.previousElementSibling;
    if (prevSibling) {
      parent.insertBefore(upperNavigation, prevSibling);
    }
  } else if (selector === "body > form > div > table:nth-child(3)") {
    parent.insertBefore(upperNavigation, parent.firstChild);
  }
}

/**
 * Clicks a radio button if it's not already checked.
 * @param abilityNodeSuffix - The suffix of the radio button's name attribute.
 */
export function clickRadioButton(abilityNodeSuffix: string) {
  const ableNode = `dataElements(ability${abilityNodeSuffix}AbleTo)`;
  const notAbleNode = `dataElements(ability${abilityNodeSuffix}UnableTo)`;
  const ableField = document.querySelector(
    `input[type="checkbox"][name="${ableNode}"]`
  );
  const notAbleField = document.querySelector(
    `input[type="checkbox"][name="${notAbleNode}"]`
  );
  if (
    !ableField?.checked &&
    !notAbleField?.checked &&
    !ableField?.disabled &&
    !notAbleField?.disabled
  ) {
    ableField?.click();
  }
}

/**
 * Clicks the "Yes" radio button for the "Discussed RTW" question if it's not already checked.
 */
export function clickDiscussedRTWRadioButtons() {
  const radioButtonDiscussYes = document.querySelector(
    'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_yes"]'
  );

  const radioButtonDiscussNo = document.querySelector(
    'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_no"]'
  );

  if (
    radioButtonDiscussYes &&
    radioButtonDiscussNo &&
    !radioButtonDiscussYes.checked &&
    !radioButtonDiscussNo.checked &&
    !radioButtonDiscussYes.disabled &&
    !radioButtonDiscussNo.disabled
  ) {
    radioButtonDiscussYes.click();
  }
}

/**
 * Moves the "Canada" and "USA" options to the top of a select element.
 * @param selectionId - The ID of the select element.
 */
export function changeCountrySelections(selectionId: string) {
  const countrySelect = document.getElementById(
    selectionId
  ) as HTMLSelectElement | null;

  if (!countrySelect || countrySelect.disabled) return;

  const usaOption = countrySelect.querySelector('option[value="USA"]');
  const canadaOption = countrySelect.querySelector('option[value="CAN"]');
  const firstOption = countrySelect?.options[0];

  if (!usaOption || !canadaOption || !firstOption) return;

  countrySelect.insertBefore(usaOption, firstOption.nextSibling);
  countrySelect.insertBefore(canadaOption, usaOption);
}

/**
 * Adjusts a date field by adding a "TODAY" button and setting the placeholder.
 * @param dateFieldID - The ID of the date field.
 */
export function adjustDateField(dateFieldID: string) {
  const dateFieldElement = document.getElementById(
    dateFieldID
  ) as HTMLInputElement | null;

  if (dateFieldElement && !dateFieldElement.disabled) {
    dateFieldElement.placeholder = "MM/DD/YYYY";

    if (dateFieldID === "dateOfBirth") {
      return;
    }

    const todayButton = Object.assign(document.createElement("button"), {
      textContent: "TODAY",
      type: "button",
      tabIndex: dateFieldElement.tabIndex,
      className: "button button-hover",
      style: "margin-left: 2px; height: 20px; transform: translateY(-1px);",
    });

    todayButton.addEventListener("click", () => {
      const today = new Date().toLocaleDateString("en-us", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
      dateFieldElement.value = today;
      dateFieldElement.dispatchEvent(new KeyboardEvent("keyup"));
    });

    let nextDayButton;

    if (
      dateFieldID === "RTWResumeDutiesStartDate" ||
      dateFieldID === "RTWModifiedDutiesStartDate" ||
      dateFieldID === "nextAppointmentDT" ||
      dateFieldID === "refAppointmentDate"
    ) {
      nextDayButton = Object.assign(document.createElement("button"), {
        textContent: "TOMORROW",
        type: "button",
        tabIndex: dateFieldElement.tabIndex,
        className: "button button-hover",
        style: "margin-left: 2px; height: 20px; transform: translateY(-1px);",
      });

      nextDayButton.addEventListener("click", () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        dateFieldElement.value = tomorrow.toLocaleDateString("en-us", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        });
        dateFieldElement.dispatchEvent(new KeyboardEvent("keyup"));
      });
    } else {
      nextDayButton = Object.assign(document.createElement("button"), {
        textContent: "YESTERDAY",
        type: "button",
        tabIndex: dateFieldElement.tabIndex,
        className: "button button-hover",
        style: "margin-left: 2px; height: 20px; transform: translateY(-1px);",
      });

      nextDayButton.addEventListener("click", () => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        dateFieldElement.value = yesterday.toLocaleDateString("en-us", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        });
        dateFieldElement.dispatchEvent(new KeyboardEvent("keyup"));
      });
    }

    dateFieldElement.insertAdjacentElement("afterend", nextDayButton);
    dateFieldElement.insertAdjacentElement("afterend", todayButton);
  }
}

/**
 * Fixes the back button URL to point to the provider portal.
 */
export function fixBackButton() {
  const backButton = document.querySelector(
    'input[value="BACK"][type="button"]'
  );
  const backButtonParent =
    backButton?.parentElement as HTMLAnchorElement | null;
  if (
    backButton &&
    backButtonParent?.href === "https://auth.telushealth.com/wsib_page"
  ) {
    backButtonParent.href = "https://providerportal.telushealth.com/";
  }
}

/**
 * Adds a title attribute to elements with an accesskey attribute to show the shortcut.
 */
export function addTitleForShortcutsToAccessKeys() {
  const accessKeyElement =
    document.querySelectorAll<HTMLElement>("[accesskey]");
  if (accessKeyElement) {
    accessKeyElement.forEach((element) => {
      const key = element.getAttribute("accesskey");
      if (key) {
        element.title = `Alt + ${key.toUpperCase()}`;
      }
    });
  }
}

export function selectUserAction() {
  const userAction = document.querySelector<HTMLSelectElement>("#userAction");
  if (userAction && !userAction.disabled && !userAction.value) {
    userAction.value = "create";
    userAction.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

export function selectServiceLocation() {
  const workLocation = document.querySelector(
    'select[name="GET_WORK_LOCATION"]'
  );
  if (
    workLocation &&
    !workLocation.disabled &&
    (!workLocation.value || workLocation.value === "0")
  ) {
    const workLocationValue = import.meta.env.WXT_WORK_LOCATION;
    const hasWorkLocation = workLocation.querySelector(
      `option[value="${workLocationValue}"]`
    );
    if (hasWorkLocation) {
      workLocation.value = workLocationValue;
      workLocation.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
}

export function notifyIfInvalidCharacters() {
  const textareas = document.querySelectorAll(
    'textarea, input[type="text"], input:not([type])'
  );

  textareas.forEach((area) =>
    area.addEventListener("input", () => {
      if (/[<>&]/.test(area.value)) {
        area.setCustomValidity("Characters <, >, and & are not allowed.");
        area.style.backgroundColor = "pink";
      } else {
        area.setCustomValidity("");
        area.style.backgroundColor = "white";
      }
      area.reportValidity();
    })
  );
}

/**
 * Free-text areas whose real limit is enforced server-side / on the printed
 * PDF but not in the HTML. `rows` is the height that fits the limit.
 */
const textareaLimits: Record<
  string,
  { maxLength: number; rows: number; cols?: number }
> = {
  understandingDesc: { maxLength: 121, rows: 2 },
  diagnosis: { maxLength: 56, rows: 1, cols: 64 },
  treatmentPlanDetails: { maxLength: 91, rows: 1 },
};

export function fixTextboxes() {
  // 1. Text inputs: the portal sets `size` independently of `maxlength`
  //    (e.g. street is maxlength=30 but drawn 110 characters wide), so the box
  //    suggests far more room than it accepts. Size each box to its limit.
  document
    .querySelectorAll<HTMLInputElement>(
      'input[maxlength]:not([type]), input[type="text"][maxlength]'
    )
    .forEach((input) => {
      const max = input.maxLength;
      if (max <= 0) return;
      const fitted = max + 2; // a little slack: Verdana capitals are wide
      if (input.size > fitted) input.size = fitted;
    });

  // 2. Textareas: apply the known limits and show a live "n / max" counter.
  for (const [name, { maxLength, rows, cols }] of Object.entries(
    textareaLimits
  )) {
    const area = document.querySelector<HTMLTextAreaElement>(
      `textarea[name="dataElements(${name})"]`
    );
    if (!area) continue;
    area.maxLength = maxLength;
    area.rows = rows;
    if (cols) area.cols = cols;
    area.style.resize = "none";
    addCharacterCounter(area, maxLength);
  }
}

function addCharacterCounter(area: HTMLTextAreaElement, max: number) {
  const counter = Object.assign(document.createElement("div"), {
    className: "smalltext",
  });
  counter.style.textAlign = "right";
  counter.style.width = `${area.offsetWidth || area.cols * 8}px`;
  const update = () => {
    const n = area.value.length;
    counter.textContent = `${n} / ${max}`;
    // Pre-filled (saved) text can already exceed a limit set after load.
    counter.style.color = n > max ? "red" : n >= max - 10 ? "#b35c00" : "";
  };
  area.addEventListener("input", update);
  area.insertAdjacentElement("afterend", counter);
  update();
}

// --- Fix Create a new Form functionality in eProvider Reporting ---

/**
 * Stores a value in session storage when the user selects the "create" option.
 */
export async function storeTheCreateOrEditView() {
  // The portal renamed PROFILE_ACTION to #userAction ("What would you like to
  // do?"); keep the old selector in case an older page still uses it.
  const profileSelect = document.querySelector<HTMLSelectElement>(
    'select#userAction, select[name="PROFILE_ACTION"]'
  );

  if (profileSelect) {
    profileSelect.addEventListener("change", async () => {
      if (profileSelect.value === "create") {
        try {
          await storage.setItem("session:createNewTelusForm", true);
        } catch (error) {
          console.log("Error setting session storage:", error);
        }
      }
    });
  }
}

/**
 * Clicks the "Create View" button if the session storage item is set.
 */
export async function selectTheCreateButton() {
  const createViewButtonElement = document.querySelector(
    'input[name="createViewButton"][type="button"]'
  );
  if (createViewButtonElement) {
    try {
      const createNew = await storage.getItem<boolean>(
        "session:createNewTelusForm"
      );

      if (createNew) {
        createViewButtonElement.click();
        await storage.removeItem("session:createNewTelusForm");
      }
    } catch (error) {
      console.log("Error in selectTheCreateOrEditView:", error);
    }
  }
}
