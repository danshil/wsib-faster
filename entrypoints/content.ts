import { Provider, Location, ProfileMap } from "@/assets/types";
import "typed-query-selector";

import {
  sensibleDefaultFieldValues,
  countrySelectionFields,
  radioButtonFields,
  dateFields,
  storageConfig,
} from "@/assets/config";
import { capitalizeFirstLetter } from "@/utils/string-utils";
import { isProfileMap } from "@/utils/type-utils";

export default defineContentScript({
  matches: ["https://*.telushealth.com/*"],
  allFrames: true,
  main() {
    console.log(
      import.meta.env.DEV
        ? "💊 WSIB faster is in development"
        : "💊 WSIB faster is running"
    );

    sensibleDefaultFieldValues.forEach((value) => autoFill(...value));

    countrySelectionFields.forEach(changeCountrySelections);

    const patientNameFunction = () => {
      const lastName = document.querySelector(
        "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(2) > td:nth-child(6)"
      );

      const firstName = document.querySelector(
        "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(3) > td:nth-child(6)"
      );

      if (firstName && lastName) {
        return `${capitalizeFirstLetter(firstName.innerText)} ${capitalizeFirstLetter(lastName.innerText)}`;
      }
      return "";
    };

    autoFill("dataElements(workerSigned)", patientNameFunction());

    radioButtonFields.forEach(clickRadioButton);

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

    expandWorkingArea();
    doubleNavigation("#footerUp", "#footerDown");
    doubleNavigation("body > form > div > table:nth-child(3)");

    dateFields.forEach(adjustDateField);

    const observer: MutationObserver = new MutationObserver(() => {
      const button = document.querySelector(
        "button#shellrewrite_disclaimer_legaldisclaimer_button_accept"
      );
      if (button && !button.disabled) {
        button.click();
        observer.disconnect();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    if (
      document.querySelector(`[name="dataElements(invoiceNum)"`) ||
      document.querySelector(`[name="dataElements(providerSignature)"`)
    ) {
      fillFieldsFromStorage();
    }
    storeTheCreateOrEditView();
    selectTheCreateButton();
    fixBackButton();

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
  const lowerNavigation = document.querySelector(selector);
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

function changeCountrySelections(selectionId: string) {
  const countrySelect =
    document.querySelector<HTMLSelectElement>(`#selectionId`);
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
  const dateFieldElement = document.querySelector(`input#${dateField}`);

  if (dateFieldElement && !dateFieldElement.disabled) {
    dateFieldElement.placeholder = "MM/DD/YYYY";

    if (dateField === "dateOfBirth") {
      return;
    }

    const todayButton = document.createElement("button");
    todayButton.textContent = "TODAY";
    todayButton.type = "button";
    todayButton.style.marginLeft = "2px";
    todayButton.style.height = "20px";
    todayButton.style.transform = "translateY(-1px)";
    todayButton.classList.add("button", "button-hover");
    todayButton.tabIndex = dateFieldElement.tabIndex;
    
    dateFieldElement.insertAdjacentElement("afterend", todayButton);

    todayButton.addEventListener("click", () => {
      const findAndClickToday = () => {
        const today = new Date();
        const todayDate = today.getDate();
        const todayMonth = today.getMonth();
        const todayYear = today.getFullYear();

        const switchEl = document.querySelector(
          ".datepicker-days .datepicker-switch"
        );
        if (!switchEl) {
          return;
        }
        const [displayedMonthName, displayedYearStr] =
          switchEl.textContent?.split(" ") as [string, string];
        const displayedMonth = [
          "January",
          "February",
          "March",
          "April",
          "May",
          "June",
          "July",
          "August",
          "September",
          "October",
          "November",
          "December",
        ].indexOf(displayedMonthName);
        const displayedYear = Number(displayedYearStr);

        if (displayedYear !== todayYear || displayedMonth !== todayMonth) {
          const prevBtn = document.querySelector(".datepicker-days th.prev");
          const nextBtn = document.querySelector(".datepicker-days th.next");
          if (
            displayedYear > todayYear ||
            (displayedYear === todayYear && displayedMonth > todayMonth)
          ) {
            prevBtn?.click();
          } else {
            nextBtn?.click();
          }
          findAndClickToday();
          return;
        }

        const dayElements = document.querySelectorAll(
          ".datepicker-days td.day:not(.old):not(.new)"
        );
        let todayElement = null;
        for (const element of dayElements) {
          if (Number(element.textContent) === todayDate) {
            todayElement = element;
            break;
          }
        }
        todayElement?.click();
      };
      dateFieldElement.focus();
      findAndClickToday();
      dateFieldElement.blur();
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

// --- Profile Loading and Filling Function ---

async function fillFieldsFromStorage() {
  try {
    const [loadedProviders, loadedLocations, lastProviderId, lastLocationId] =
      await Promise.all([
        storageConfig.savedProviders.getValue(),
        storageConfig.savedLocations.getValue(),
        storageConfig.lastProviderId.getValue(),
        storageConfig.lastLocationId.getValue(),
      ]);

    const activeProvider =
      lastProviderId && isProfileMap(loadedProviders)
        ? loadedProviders[lastProviderId]
        : Object.values(loadedProviders).find((provider) => provider.isDefault);

    const activeLocation =
      lastLocationId && isProfileMap(loadedLocations)
        ? loadedLocations[lastLocationId]
        : Object.values(loadedLocations).find((location) => location.isDefault);

    if (!activeProvider || !activeLocation) {
      return;
    }

    const fieldSpecs: [string, string, boolean][] = [
      ["invoiceNum", activeProvider?.invoiceNum, false],
      ["HSTRegistrationNumber", activeProvider?.hstNumber, false],
      ["provStreet", activeLocation?.streetAddress, true],
      ["provCity", activeLocation?.city, true],
      ["provCountryCode", activeLocation?.country, true],
      ["provProvince", activeLocation?.province || "ON", true],
      ["provPostalCode", activeLocation?.postalCode, true],
      ["provPhoneNumber", activeLocation?.phoneNumber, true],
      ["provFaxNumber", activeLocation?.faxNumber, true],
      [
        "standardDesignation",
        activeProvider.designation &&
          `standardDesignation_${activeProvider.designation}`,
        false,
      ],
      ["providerSignature", activeProvider?.providerName, false],
      [
        "designation",
        activeProvider.designation &&
          `designation_${activeProvider.designation}`,
        false,
      ],
      ["providerStreet", activeLocation?.streetAddress, true],
      ["providerCity", activeLocation?.city, true],
      ["providerCountryCode", activeLocation?.country, true],
      ["providerProvince", activeLocation?.province || "ON", true],
      ["providerPostalCode", activeLocation?.postalCode, true],
      ["providerPhone", activeLocation?.phoneNumber, true],
      ["providerFax", activeLocation?.faxNumber, true],
    ];

    fieldSpecs.forEach(([suffix, value, overwrite]) =>
      autoFill(`dataElements(${suffix})`, value, overwrite)
    );
  } catch (error) {
    console.log("Error loading and filling profiles:", error);
  }
}
