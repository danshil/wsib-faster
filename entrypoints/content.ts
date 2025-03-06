import capitalizeFirstLetter from "@/utils/capitalizeFirstLetter";
import { Provider, Location } from "@/assets/types";

interface Fields {
  [index: string]: [string, boolean];
}

export default defineContentScript({
  matches: ["https://*.telushealth.com/*"],
  allFrames: true,
  main() {
    console.log("💊 WSIB faster is running");

    const fieldsToFill: Fields = {
      claimNumber: ["NOCLAIM", false],
      formType: ["Form8", false],
      "dataElements(countryCode)": ["CAN", false],
      "dataElements(province)": ["ON", false],
      "dataElements(workerCountryCode)": ["CAN", false],
      "dataElements(workerProvince)": ["ON", false],
      "dataElements(employerCountryCode)": ["CAN", false],
      "dataElements(employerProvince)": ["ON", false],
      "dataElements(followupAppointment)": [
        "followupAppointment_AsNeeded",
        false,
      ],
    };

    for (const [nodeName, [replacementText, overwrite]] of Object.entries(
      fieldsToFill,
    )) {
      autoFill(nodeName, replacementText, overwrite);
    }

    const countrySelectionArray = [
      "countrySelectId",
      "workerCountrySelectId",
      "employerCountrySelectId",
      "providerCountrySelectId",
    ];

    countrySelectionArray.forEach((countrySelectionId) => {
      changeCountrySelections(countrySelectionId);
    });

    const patientNameFunction = () => {
      const lastName = document.querySelector<HTMLElement>(
        "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(2) > td:nth-child(6)",
      );

      const firstName = document.querySelector<HTMLElement>(
        "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(3) > td:nth-child(6)",
      );

      if (firstName && lastName) {
        return `${capitalizeFirstLetter(firstName.innerText)} ${capitalizeFirstLetter(lastName.innerText)}`;
      }
      return "";
    };

    autoFill("dataElements(workerSigned)", patientNameFunction());

    const radioArray = [
      "BendTwist",
      "Climb",
      "Kneel",
      "Lift",
      "OperateHeavyEquipment",
      "OperateMotorVehicle",
      "PushPull",
      "Sit",
      "Stand",
      "UsePublicTransportation",
      "UseUpperExtremities",
      "Walk",
    ];

    radioArray.forEach((element) => {
      clickRadioButton(element);
    });

    const radioButtonDiscussYes = document.querySelector<HTMLInputElement>(
      'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_yes"]',
    );

    const radioButtonDiscussNo = document.querySelector<HTMLInputElement>(
      'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_no"]',
    );

    if (
      radioButtonDiscussYes &&
      radioButtonDiscussNo &&
      !radioButtonDiscussNo.checked
    ) {
      radioButtonDiscussYes.click();
    }

    expandWorkingArea();
    doubleFooter();

    const dateFields = [
      "dateOfBirth",
      "accidentDT",
      "serviceDate",
      "RTWResumeDutiesStartDate",
      "RTWModifiedDutiesStartDate",
      "nextAppointmentDT",
      "refAppointmentDate",
      "assessmentDate",
    ];

    dateFields.forEach((dateField) => {
      const dateFieldElement = document.querySelector<HTMLInputElement>(
        `#${dateField}`,
      );

      dateFieldElement && (dateFieldElement.placeholder = "MM/DD/YYYY");
    });

    const observer: MutationObserver = new MutationObserver(() => {
      const button = document.querySelector<HTMLButtonElement>(
        "button#shellrewrite_disclaimer_legaldisclaimer_button_accept",
      );
      if (button) {
        button.click();
        observer.disconnect();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    loadAndFill();

    storeTheCreateOrEditView();
    selectTheCreateButton();
  },
});

function autoFill(
  nodeName: string,
  replacementText: string,
  overwrite: boolean = false,
) {
  const field = document.querySelector<HTMLFormElement>(`[name="${nodeName}"]`);
  if (field && (!field.value || overwrite)) {
    field.value = replacementText;
    field.dispatchEvent(new Event("change"));
  }
}

function expandWorkingArea() {
  const div =
    document.querySelector("#footerUp")?.previousElementSibling
      ?.firstElementChild;
  if (div) {
    div.removeAttribute("style");
    const body = document.querySelector<HTMLBodyElement>("#body");
    body && (body.style.paddingBottom = "0px");
  }
}

function doubleFooter() {
  const footerUp = document.querySelector<HTMLDivElement>("#footerUp");
  const parent = footerUp?.parentElement;
  if (parent) {
    const currentIndex = Array.prototype.indexOf.call(
      parent.children,
      footerUp,
    );
    const footerDown = footerUp.cloneNode(true) as HTMLDivElement;
    footerDown.setAttribute("id", "footerDown");
    parent.insertBefore(footerDown, parent.children[currentIndex - 1]);
  }
}

function clickRadioButton(truncatedNodeName: string) {
  const ableNode = `dataElements(ability${truncatedNodeName}AbleTo)`;
  const notAbleNode = `dataElements(ability${truncatedNodeName}UnableTo)`;
  const ableField =
    document.querySelector<HTMLInputElement>(`input[type="checkbox"][name="${ableNode}"]
`);
  const notAbleField =
    document.querySelector<HTMLInputElement>(`input[type="checkbox"][name="${notAbleNode}"]
`);
  if (!ableField?.checked && !notAbleField?.checked) {
    ableField?.click();
  }
}

function changeCountrySelections(selectionId: string) {
  const countrySelect = document.getElementById(
    selectionId,
  ) as HTMLSelectElement;
  if (countrySelect) {
    const usaOption = countrySelect.querySelector('option[value="USA"]');
    const canadaOption = countrySelect.querySelector('option[value="CAN"]');
    if (usaOption && canadaOption) {
      const firstOption = countrySelect?.options[0];
      countrySelect.insertBefore(usaOption, firstOption.nextSibling);
      countrySelect.insertBefore(canadaOption, usaOption);
    }
  }
}

async function loadAndFill() {
  try {
    const result = await browser.storage.local.get([
      "savedProviders",
      "savedLocations",
      "lastProvider",
      "lastLocation",
    ]);

    const savedProviders: Record<string, Provider> =
      result.savedProviders || {};
    const savedLocations: Record<string, Location> =
      result.savedLocations || {};
    const lastProvider: string | undefined = result.lastProvider;
    const lastLocation: string | undefined = result.lastLocation;

    let activeProvider: Provider | undefined;
    if (lastProvider && savedProviders[lastProvider]) {
      activeProvider = savedProviders[lastProvider];
    } else {
      activeProvider = Object.values(savedProviders).find(
        (provider) => provider.isDefault === true,
      );
    }

    let activeLocation: Location | undefined;
    if (lastLocation && savedLocations[lastLocation]) {
      activeLocation = savedLocations[lastLocation];
    } else {
      activeLocation = Object.values(savedLocations).find(
        (location) => location.isDefault === true,
      );
    }

    if (!activeProvider) {
      console.log(
        "No provider profile found.  Loading from environment variables.",
      );
      activeProvider = {
        id: "NONE",
        profileName: "NONE",
        providerName: import.meta.env.WXT_PROVIDER,
        designation: import.meta.env.WXT_DESIGNATION,
        invoiceNum: import.meta.env.WXT_INVOICE_NUM,
        hstNumber: import.meta.env.WXT_HST_REGISTRATION_NUM,
        isDefault: false,
      };
    }

    if (!activeLocation) {
      console.warn(
        "No location profile found.  Loading from environment variables.",
      );
      activeLocation = {
        id: "NONE",
        profileName: "NONE",
        streetAddress: import.meta.env.WXT_STREET,
        city: import.meta.env.WXT_CITY,
        postalCode: import.meta.env.WXT_POSTAL_CODE,
        country: import.meta.env.WXT_COUNTRY,
        province: import.meta.env.WXT_PROVINCE,
        phoneNumber: import.meta.env.WXT_PHONE,
        faxNumber: import.meta.env.WXT_FAX,
        isDefault: false,
      };
    }

    const fieldsToFill: Fields = {
      "dataElements(invoiceNum)": [activeProvider?.invoiceNum, false],
      "dataElements(HSTRegistrationNumber)": [activeProvider?.hstNumber, false],
      "dataElements(provStreet)": [activeLocation?.streetAddress, true],
      "dataElements(provPostalCode)": [activeLocation?.postalCode, true],
      "dataElements(provPhoneNumber)": [activeLocation?.phoneNumber, true],
      "dataElements(provFaxNumber)": [activeLocation?.faxNumber, true],
      "dataElements(standardDesignation)": [
        `standardDesignation_${activeProvider?.designation}`,
        false,
      ],
      "dataElements(providerSignature)": [activeProvider?.providerName, false],

      "dataElements(designation)": [
        `designation_${activeProvider?.designation}`,
        false,
      ],
      "dataElements(providerStreet)": [activeLocation?.streetAddress, true],
      "dataElements(providerPhone)": [activeLocation?.phoneNumber, true],
      "dataElements(providerFax)": [activeLocation?.faxNumber, true],
    };

    for (const [nodeName, [replacementText, overwrite]] of Object.entries(
      fieldsToFill,
    )) {
      autoFill(nodeName, replacementText, overwrite);
    }
  } catch (error) {
    console.log("Error loading and filling profiles:", error);
  }
}

async function storeTheCreateOrEditView() {
  const profileSelect = document.querySelector<HTMLSelectElement>(
    'select[name="PROFILE_ACTION"]',
  );

  if (profileSelect) {
    profileSelect.addEventListener("change", async () => {
      if (profileSelect.value === "create") {
        try {
          await browser.storage.session.set({ create_new_telus_form: true });
        } catch (error) {
          console.log("Error setting session storage:", error);
        }
      }
    });
  }
}

async function selectTheCreateButton() {
  const createViewButtonElement = document.querySelector<HTMLButtonElement>(
    'input[name="createViewButton"]',
  );
  if (createViewButtonElement) {
    try {
      const storageResult = await browser.storage.session.get(
        "create_new_telus_form",
      );

      if (storageResult.create_new_telus_form) {
        createViewButtonElement.click();
        await browser.storage.session.clear();
      }
    } catch (error) {
      console.log("Error in selectTheCreateOrEditView:", error);
    }
  }
}
