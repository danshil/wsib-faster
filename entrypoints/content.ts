import { Provider, Location, TelusFields } from "@/assets/types";
import {
  defaultFields,
  countrySelectionFields,
  radioButtonFields,
  dateFields,
} from "@/assets/config";
import { capitalizeFirstLetter } from "@/utils/string-utils";

export default defineContentScript({
  matches: ["https://*.telushealth.com/*"],
  allFrames: true,
  main() {
    console.log(
      import.meta.env.DEV
        ? "💊 WSIB faster is in development"
        : "💊 WSIB faster is running"
    );

    for (const [nodeName, [replacementText, overwrite]] of Object.entries(
      defaultFields
    )) {
      autoFill(nodeName, replacementText, overwrite);
    }

    countrySelectionFields.forEach(changeCountrySelections);

    const patientNameFunction = () => {
      const lastName = document.querySelector<HTMLElement>(
        "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(2) > td:nth-child(6)"
      );

      const firstName = document.querySelector<HTMLElement>(
        "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(3) > td:nth-child(6)"
      );

      if (firstName && lastName) {
        return `${capitalizeFirstLetter(firstName.innerText)} ${capitalizeFirstLetter(lastName.innerText)}`;
      }
      return "";
    };

    autoFill("dataElements(workerSigned)", patientNameFunction());

    radioButtonFields.forEach(clickRadioButton);

    const radioButtonDiscussYes = document.querySelector<HTMLInputElement>(
      'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_yes"]'
    );

    const radioButtonDiscussNo = document.querySelector<HTMLInputElement>(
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

    expandWorkingArea();
    doubleNavigation("#footerUp", "#footerDown");
    doubleNavigation("body > form > div > table:nth-child(3)");

    dateFields.forEach(adjustDateField);

    const observer: MutationObserver = new MutationObserver(() => {
      const button = document.querySelector<HTMLButtonElement>(
        "button#shellrewrite_disclaimer_legaldisclaimer_button_accept"
      );
      if (button && !button.disabled) {
        button.click();
        observer.disconnect();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    loadAndFill();
    storeTheCreateOrEditView();
    selectTheCreateButton();
    fixBackButton();

    // for (const [buttonId, buttonKey] of Object.entries(buttonsForShortcut)) {
    //   addKeyboardShortcuts(buttonId, buttonKey);
    // }

    addTitleforAccessKey();
  },
});

// --- DOM Manipulation Functions ---

function autoFill(
  nodeName: string,
  replacementValue: string,
  overwrite: boolean = false
) {
  const field = document.querySelector<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  >(`[name="${nodeName}"]`);
  if (field && (!field.value || overwrite) && !field.disabled) {
    field.value = replacementValue;
    field.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

function expandWorkingArea() {
  const el =
    document.querySelector("#footerUp")?.previousElementSibling
      ?.firstElementChild;
  if (el) {
    el.removeAttribute("style");
    const body = document.querySelector<HTMLBodyElement>("#body");
    body && (body.style.paddingBottom = "0px");
    return;
  }
  const submiteEl = document.querySelector<HTMLDivElement>(
    'form[name="formsBaseForm"] > div'
  );
  if (submiteEl) {
    submiteEl.style.height = "75vh";
    return;
  }
}

function doubleNavigation(selector: string, newSelector?: string) {
  const lowerNavigation = document.querySelector<HTMLElement>(selector);
  if (!lowerNavigation) return;

  const parent = lowerNavigation?.parentElement;
  if (parent) {
    const currentIndex = Array.from(parent.children).indexOf(lowerNavigation);
    const upperNavigation = lowerNavigation.cloneNode(true);
    if (newSelector && upperNavigation instanceof HTMLElement) {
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
  const ableField = document.querySelector<HTMLInputElement>(
    `input[type="checkbox"][name="${ableNode}"]`
  );
  const notAbleField = document.querySelector<HTMLInputElement>(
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

function changeCountrySelections(selectionId: string) {
  const countrySelect = document.getElementById(
    selectionId
  ) as HTMLSelectElement;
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
  const dateFieldElement = document.querySelector<HTMLInputElement>(
    `#${dateField}`
  );

  if (dateFieldElement && !dateFieldElement.disabled) {
    dateFieldElement.placeholder = "MM/DD/YYYY";

    if (dateField === "dateOfBirth") {
      return;
    }

    const todayButton = document.createElement("button");
    todayButton.textContent = "Today";
    todayButton.type = "button";
    todayButton.style.marginLeft = "2px";
    todayButton.tabIndex = dateFieldElement.tabIndex;

    todayButton.addEventListener("click", () => {
      dateFieldElement.focus();

      const findAndClickToday = () => {
        const today = new Date();
        const todayDate = today.getDate();

        const dayElements = document.querySelectorAll(
          ".datepicker-days td.day:not(.old):not(.new)"
        );

        let todayElement = null;
        for (const element of dayElements) {
          if (Number(element.textContent) === todayDate) {
            todayElement = element as HTMLTableCellElement;
            break;
          }
        }

        if (todayElement) {
          todayElement.click();
          dateFieldElement.blur();
        } else {
          setTimeout(findAndClickToday, 50);
        }
      };

      findAndClickToday();
    });

    dateFieldElement.insertAdjacentElement("afterend", todayButton);
  }
}

function fixBackButton() {
  const backButton = document.querySelector<HTMLInputElement>(
    'input[value="BACK"][type="button"]'
  );
  const backButtonParent = backButton?.parentElement;
  if (
    backButton &&
    backButtonParent instanceof HTMLAnchorElement &&
    backButtonParent?.href === "https://auth.telushealth.com/wsib_page"
  ) {
    backButtonParent.href = "https://providerportal.telushealth.com/";
  }
}

// function addKeyboardShortcuts(buttonId: string, buttonKey: string) {
//   const buttons = document.querySelectorAll<HTMLButtonElement>(
//     `button#${buttonId}`
//   );
//   buttons.forEach((button) => {
//     if (!button.hasAttribute("accesskey")) return;
//     button.title = `Alt + ${buttonKey.toUpperCase()}`;
//     document?.addEventListener("keydown", (event) => {
//       if (event.altKey && event.key === buttonKey) {
//         button?.click();
//       }
//     });
//   });
// }

function addTitleforAccessKey() {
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
  const profileSelect = document.querySelector<HTMLSelectElement>(
    'select[name="PROFILE_ACTION"]'
  );

  if (profileSelect) {
    profileSelect.addEventListener("change", async () => {
      if (profileSelect.value === "create") {
        try {
          await browser.storage.session.set({ createNewTelusForm: true });
        } catch (error) {
          console.log("Error setting session storage:", error);
        }
      }
    });
  }
}

async function selectTheCreateButton() {
  const createViewButtonElement = document.querySelector<HTMLInputElement>(
    'input[name="createViewButton"][type="button"]'
  );
  if (createViewButtonElement) {
    try {
      const storageResult =
        await browser.storage.session.get("createNewTelusForm");

      if (storageResult.createNewTelusForm) {
        createViewButtonElement.click();
        await browser.storage.session.remove("createNewTelusForm");
      }
    } catch (error) {
      console.log("Error in selectTheCreateOrEditView:", error);
    }
  }
}

// --- Profile Loading and Filling Function ---

async function loadAndFill() {
  try {
    const sessionData = await browser.storage.session.get([
      "lastProvider",
      "lastLocation",
    ]);

    const localData = await browser.storage.local.get([
      "savedProviders",
      "savedLocations",
    ]);

    const savedProviders: Record<string, Provider> =
      localData.savedProviders || {};
    const savedLocations: Record<string, Location> =
      localData.savedLocations || {};

    let activeProvider: Provider | undefined;

    if (sessionData.lastProvider && savedProviders[sessionData.lastProvider]) {
      activeProvider = savedProviders[sessionData.lastProvider];
    } else {
      activeProvider = Object.values(savedProviders).find(
        (provider) => provider.isDefault === true
      );
    }

    let activeLocation: Location | undefined;

    if (sessionData.lastLocation && savedLocations[sessionData.lastLocation]) {
      activeLocation = savedLocations[sessionData.lastLocation];
    } else {
      activeLocation = Object.values(savedLocations).find(
        (location) => location.isDefault === true
      );
    }

    if (!activeProvider || !activeLocation) {
      return;
    }

    const fieldsToFill: TelusFields = {
      "dataElements(invoiceNum)": [activeProvider?.invoiceNum, false],
      "dataElements(HSTRegistrationNumber)": [activeProvider?.hstNumber, false],
      "dataElements(provStreet)": [activeLocation?.streetAddress, true],
      "dataElements(provCity)": [activeLocation?.city, true],
      "dataElements(provCountryCode)": [activeLocation?.country, true],
      "dataElements(provProvince)": [activeLocation?.province || "ON", true],
      "dataElements(provPostalCode)": [activeLocation?.postalCode, true],
      "dataElements(provPhoneNumber)": [activeLocation?.phoneNumber, true],
      "dataElements(provFaxNumber)": [activeLocation?.faxNumber, true],
      "dataElements(standardDesignation)": [
        activeProvider.designation &&
          `standardDesignation_${activeProvider.designation}`,
        false,
      ],
      "dataElements(providerSignature)": [activeProvider?.providerName, false],
      "dataElements(designation)": [
        activeProvider.designation &&
          `designation_${activeProvider.designation}`,
        false,
      ],
      "dataElements(providerStreet)": [activeLocation?.streetAddress, true],
      "dataElements(providerCity)": [activeLocation?.city, true],
      "dataElements(providerCountryCode)": [activeLocation?.country, true],
      "dataElements(providerProvince)": [
        activeLocation?.province || "ON",
        true,
      ],
      "dataElements(providerPostalCode)": [activeLocation?.postalCode, true],
      "dataElements(providerPhone)": [activeLocation?.phoneNumber, true],
      "dataElements(providerFax)": [activeLocation?.faxNumber, true],
    };

    for (const [nodeName, [replacementText, overwrite]] of Object.entries(
      fieldsToFill
    )) {
      autoFill(nodeName, replacementText, overwrite);
    }
  } catch (error) {
    console.log("Error loading and filling profiles:", error);
  }
}
