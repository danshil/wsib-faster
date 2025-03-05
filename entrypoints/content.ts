import capitalizeFirstLetter from "@/utils/capitalizeFirstLetter";
import { Provider, Location } from "@/assets/types";
import { cloneElement } from "react";

interface Fields {
  [index: string]: [string, boolean];
}

export default defineContentScript({
  matches: ["https://*.telushealth.com/*"],
  allFrames: true,
  main() {
    console.log("💊 WSIB faster is running");

    // chrome.storage.local.get(
    //   ["providers", "locations", "lastProviderId", "lastLocationId"],
    //   (result) => {
    //     const providers: Provider[] = result.providers || [];
    //     const locations: Location[] = result.locations || [];
    //     const lastProvider = providers.find(
    //       (p) => p.id === result.lastProviderId,
    //     );
    //     const lastLocation = locations.find(
    //       (l) => l.id === result.lastLocationId,
    //     );

    //     const fieldsToFill: Fields = {
    //       "dataElements(provStreet)": [lastLocation?.streetAddress || "", true],
    //       "dataElements(provPostalCode)": [
    //         lastLocation?.postalCode || "",
    //         true,
    //       ],
    //       "dataElements(provPhoneNumber)": [
    //         lastLocation?.phoneNumber || "",
    //         true,
    //       ],
    //       "dataElements(provFaxNumber)": [lastLocation?.faxNumber || "", true],
    //       "dataElements(standardDesignation)": [
    //         `standardDesignation_${lastProvider?.designation}` || "",
    //         false,
    //       ],
    //       "dataElements(providerSignature)": [lastProvider?.name || "", false],
    //     };

    //     for (const [nodeName, [replacementText, overwrite]] of Object.entries(
    //       fieldsToFill,
    //     )) {
    //       autoFill(nodeName, replacementText, overwrite);
    //     }
    //   },
    // );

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

    const countrySelectionArray = [
      "countrySelectId",
      "workerCountrySelectId",
      "employerCountrySelectId",
      "providerCountrySelectId",
    ];

    countrySelectionArray.forEach((countrySelectionId) => {
      changeCountrySelections(countrySelectionId);
    });

    const fieldsToFill: Fields = {
      claimNumber: ["NOCLAIM", false],
      formType: ["Form8", false],
      "dataElements(countryCode)": ["CAN", false],
      "dataElements(province)": ["ON", false],

      "dataElements(invoiceNum)": [import.meta.env.WXT_INVOICE_NUM, false],
      // 'dataElements(HSTRegistrationNumber)': [import.meta.env.WXT_REGISTRATION_AMOUNT, false],
      // 'dataElements(HSTAmountBilled)': [import.meta.env.WXT_AMOUNT_BILLED, false],
      "dataElements(provStreet)": [import.meta.env.WXT_STREET, true],
      "dataElements(provPostalCode)": [import.meta.env.WXT_POSTAL_CODE, true],
      "dataElements(provPhoneNumber)": [import.meta.env.WXT_PHONE, true],
      "dataElements(provFaxNumber)": [import.meta.env.WXT_FAX, true],
      "dataElements(standardDesignation)": [
        `standardDesignation_${import.meta.env.WXT_DESIGNATION}`,
        false,
      ],
      "dataElements(followupAppointment)": [
        "followupAppointment_AsNeeded",
        false,
      ],
      "dataElements(providerSignature)": [import.meta.env.WXT_PROVIDER, false],

      "dataElements(workerCountryCode)": ["CAN", false],
      "dataElements(workerProvince)": ["ON", false],
      "dataElements(employerCountryCode)": ["CAN", false],
      "dataElements(employerProvince)": ["ON", false],
      "dataElements(designation)": [
        `designation_${import.meta.env.WXT_DESIGNATION}`,
        false,
      ],
      "dataElements(providerStreet)": [import.meta.env.WXT_STREET, true],
      "dataElements(providerPhone)": [import.meta.env.WXT_PHONE, true],
      "dataElements(providerFax)": [import.meta.env.WXT_FAX, true],
    };

    for (const [nodeName, [replacementText, overwrite]] of Object.entries(
      fieldsToFill,
    )) {
      autoFill(nodeName, replacementText, overwrite);
    }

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

    //autoFill patient signature
    autoFill("dataElements(workerSigned)", patientNameFunction());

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

async function storeTheCreateOrEditView() {
  const profileSelect = document.querySelector<HTMLSelectElement>(
    'select[name="PROFILE_ACTION"]',
  );

  if (profileSelect) {
    profileSelect.addEventListener("change", async () => {
      if (profileSelect.value === "create") {
        try {
          await chrome.storage.session.set({ create_new_telus_form: true });
        } catch (error) {
          console.error("Error setting session storage:", error);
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
      console.error("Error in selectTheCreateOrEditView:", error);
    }
  }
}
