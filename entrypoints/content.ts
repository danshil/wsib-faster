import "typed-query-selector";

import {
  sensibleDefaultFieldValues,
  countrySelectionFields,
  radioButtonFields,
  dateFields,
} from "@/assets/config";
import { capitalizeFirstLetter } from "@/utils/string-utils";
import { autoFill } from "@/utils/scripts";

export default defineContentScript({
  matches: ["https://*.telushealth.com/*"],
  allFrames: true,
  main() {
    console.log(
      import.meta.env.DEV
        ? "💊 WSIB faster is in development"
        : "💊 WSIB faster is running"
    );

    storeTheCreateOrEditView();
    selectTheCreateButton();
    sensibleDefaultFieldValues.forEach((value) => autoFill(...value, false));
    countrySelectionFields.forEach(changeCountrySelections);
    autoFill("dataElements(workerSigned)", capitalizeName(), false);
    radioButtonFields.forEach(clickRadioButton);
    clickDiscussedRTWRadioButtons();
    expandWorkingArea();
    doubleNavigation("#footerUp", "#footerDown");
    doubleNavigation("body > form > div > table:nth-child(3)");
    dateFields.forEach(adjustDateField);
    addTitleForShortcutsToAccessKeys();
    fixBackButton();
  },
});

// --- DOM Manipulation Functions ---

function capitalizeName() {
  const lastName = document
    .querySelector(
      "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(2) > td:nth-child(6)"
    )
    ?.textContent?.trim();

  const firstName = document
    .querySelector(
      "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(3) > td:nth-child(6)"
    )
    ?.textContent?.trim();

  if (firstName && lastName) {
    return `${capitalizeFirstLetter(firstName)} ${capitalizeFirstLetter(lastName)}`;
  }
  return "";
}

function expandWorkingArea() {
  const el =
    document.getElementById("footerUp")?.previousElementSibling
      ?.firstElementChild;
  if (el) {
    el.removeAttribute("style");
    const body = document.querySelector("body");
    body && (body.style.paddingBottom = "0px");
    return;
  }
  const submiteEl = document.querySelector('form[name="formsBaseForm"] > div');
  if (submiteEl) {
    submiteEl.style.height = "75vh";
    return;
  }
}

function doubleNavigation(selector: string, newSelector?: string) {
  const lowerNavigation = selector.startsWith("#")
    ? document.getElementById(selector.substring(1))
    : document.querySelector(selector);
  if (!lowerNavigation) return;

  const parent = lowerNavigation?.parentElement;
  if (parent) {
    const currentIndex = Array.from(parent.children).indexOf(lowerNavigation);
    const upperNavigation = lowerNavigation.cloneNode(
      true
    ) as typeof lowerNavigation;
    if (newSelector) {
      upperNavigation.setAttribute("id", newSelector);
    }
    if (selector === "#footerUp") {
      parent.insertBefore(upperNavigation, parent.children[currentIndex - 1]);
    } else if (selector === "body > form > div > table:nth-child(3)") {
      parent.insertBefore(upperNavigation, parent.firstChild);
    }
  }
}

function clickRadioButton(abilityNodeSuffix: string) {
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

function clickDiscussedRTWRadioButtons() {
  const radioButtonDiscussYes = document.querySelector(
    'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_yes"]'
  );

  const radioButtonDiscussNo = document.querySelector(
    'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_no"]'
  );

  if (
    radioButtonDiscussYes &&
    radioButtonDiscussNo &&
    !radioButtonDiscussNo.checked &&
    !radioButtonDiscussYes.disabled &&
    !radioButtonDiscussNo.disabled
  ) {
    radioButtonDiscussYes.click();
  }
}

function changeCountrySelections(selectionId: string) {
  const countrySelect = document.getElementById(
    selectionId
  ) as HTMLSelectElement | null;
  if (countrySelect && !countrySelect.disabled) {
    const usaOption = countrySelect.querySelector('option[value="USA"]');
    const canadaOption = countrySelect.querySelector('option[value="CAN"]');
    if (usaOption && canadaOption) {
      const firstOption = countrySelect?.options[0];
      countrySelect.insertBefore(usaOption, firstOption.nextSibling);
      countrySelect.insertBefore(canadaOption, usaOption);
    }
  }
}

function adjustDateField(dateField: string) {
  const dateFieldElement = document.getElementById(
    dateField
  ) as HTMLInputElement | null;

  if (dateFieldElement && !dateFieldElement.disabled) {
    dateFieldElement.placeholder = "MM/DD/YYYY";

    if (dateField === "dateOfBirth") {
      return;
    }

    const todayButton = Object.assign(document.createElement("button"), {
      textContent: "TODAY",
      type: "button",
      tabIndex: dateFieldElement.tabIndex,
      className: "button button-hover",
      style: "margin-left: 2px; height: 20px; transform: translateY(-1px);",
    });

    dateFieldElement.insertAdjacentElement("afterend", todayButton);

    todayButton.addEventListener("click", () => {
      const today = new Date().toLocaleDateString("en-us", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
      dateFieldElement.value = today;
      dateFieldElement.dispatchEvent(new KeyboardEvent("keyup"));
    });
  }
}

function fixBackButton() {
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

function addTitleForShortcutsToAccessKeys() {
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

// --- Session Storage Functions ---

async function storeTheCreateOrEditView() {
  const profileSelect = document.querySelector('select[name="PROFILE_ACTION"]');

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

async function selectTheCreateButton() {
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
