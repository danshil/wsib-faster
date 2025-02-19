import capitalizeFirstLetter from "@/utils/capitalizeFirstLetter";

export default defineContentScript({
  matches: [
    "https://providerportal.telushealth.com/*",
    "https://hsmportal.telushealth.com/*",
  ],
  allFrames: true,
  main() {
    console.log("💊 WSIB faster is running");

    interface Fields {
      [index: string]: [string, boolean];
    }

    function autoFill(
      nodeName: string,
      replacementText: string,
      overwrite: boolean = false,
    ) {
      const field = document.querySelector(
        `[name="${nodeName}"]`,
      ) as HTMLFormElement;
      if (field && (!field.value || overwrite)) {
        field.value = replacementText;
        if (field.hasAttribute("onchange")) {
          field.dispatchEvent(new Event("change"));
        }
      }
    }

    const fieldsToFill: Fields = {
      claimNumber: ["NOCLAIM", false],
      formType: ["Form8", false],
      "dataElements(countryCode)": ["CAN", false],
      "dataElements(province)": ["ON", false],
      "dataElements(invoiceNum)": [import.meta.env.WXT_INVOICE_NUM, false],
      // 'dataElements(HSTRegistrationNumber)': [import.meta.env.WXT_REGISTRATION_AMOUNT, false],
      // 'dataElements(HSTAmountBilled)': [import.meta.env.WXT_AMOUNT_BILLED, false],
      "dataElements(provStreet)": [import.meta.env.WXT_PROV_STREET, true],
      "dataElements(provPostalCode)": [
        import.meta.env.WXT_PROV_POSTAL_CODE,
        true,
      ],
      "dataElements(provPhoneNumber)": [
        import.meta.env.WXT_PROV_PHONE_NUMBER,
        true,
      ],
      "dataElements(provFaxNumber)": [
        import.meta.env.WXT_PROV_FAX_NUMBER,
        true,
      ],
      "dataElements(standardDesignation)": [
        import.meta.env.WXT_STANDARD_DESIGATION,
        false,
      ],
      "dataElements(followupAppointment)": [
        "followupAppointment_AsNeeded",
        false,
      ],
      "dataElements(providerSignature)": [
        import.meta.env.WXT_PROVIDER_SIGNATURE,
        false,
      ],
      "dataElements(workerCountryCode)": ["CAN", false],
      "dataElements(workerProvince)": ["ON", false],
      "dataElements(employerCountryCode)": ["CAN", false],
      "dataElements(employerProvince)": ["ON", false],
      "dataElements(designation)": [import.meta.env.WXT_DESIGNATION, false],
      "dataElements(providerPhone)": [import.meta.env.WXT_PROVIDER_PHONE, true],
      "dataElements(providerFax)": [import.meta.env.WXT_PROVIDER_FAX, true],
    };

    for (const [nodeName, [replacementText, overwrite]] of Object.entries(
      fieldsToFill,
    )) {
      autoFill(nodeName, replacementText, overwrite);
    }

    //autoFill signature
    autoFill(
      "dataElements(workerSigned)",
      (() => {
        const lastName = document.querySelector(
          "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(2) > td:nth-child(6)",
        ) as HTMLElement;

        const firstName = document.querySelector(
          "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(3) > td:nth-child(6)",
        ) as HTMLElement;

        if (firstName && lastName) {
          return `${capitalizeFirstLetter(
            firstName.innerText,
          )} ${capitalizeFirstLetter(lastName.innerText)}`;
        }
        return "";
      })(),
    );

    function clickRadioButton(truncatedNodeName: string) {
      const ableNode = `dataElements(ability${truncatedNodeName}AbleTo)`;
      const notAbleNode = `dataElements(ability${truncatedNodeName}UnableTo)`;
      const ableField =
        document.querySelector(`input[type="checkbox"][name="${ableNode}"]
`) as HTMLInputElement;
      const notAbleField =
        document.querySelector(`input[type="checkbox"][name="${notAbleNode}"]
`) as HTMLInputElement;
      if (
        !ableField?.checked &&
        !notAbleField?.checked
      ) {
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

    const radioButtonDiscussYes = document.querySelector(
      'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_yes"]',
    ) as HTMLInputElement;

    const radioButtonDiscussNo = document.querySelector(
      'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_no"]',
    ) as HTMLInputElement;

    if (
      radioButtonDiscussYes &&
      radioButtonDiscussNo &&
      !radioButtonDiscussNo.checked
    ) {
      radioButtonDiscussYes.click();
    }

    function expandIFrame(): void {
      const iFrame = document.querySelector("#footerUp")?.previousElementSibling
        ?.firstElementChild as HTMLElement;
      if (iFrame) {
        iFrame.style.height = "";
        iFrame.style.overflow = "visible";

        const body = document.querySelector("#body") as HTMLElement;
        body && (body.style.paddingBottom = "0px");
      }
    }
    expandIFrame();

    function moveFooter(): void {
      const footerUp = document.querySelector("#footerUp") as HTMLElement;
      const parent = footerUp?.parentElement;
      if (parent) {
        const currentIndex = Array.from(parent.children).indexOf(footerUp);
        parent.insertBefore(footerUp, parent.children[currentIndex - 1]);
      }
    }
    moveFooter();

    const dateFields = [
      "dateOfBirth",
      "accidentDT",
      "serviceDate",
      "RTWResumeDutiesStartDate",
      "RTWModifiedDutiesStartDate",
      "nextAppointmentDT",
      "refAppointmentDate",
    ];

    dateFields.forEach((dateField) => {
      const dateFieldElement = document.querySelector(
        `#${dateField}`,
      ) as HTMLInputElement;

      dateFieldElement && (dateFieldElement.placeholder = "MM/DD/YYYY");
    });

    function clickDisclaimer() {
      const disclaimerButton = document.getElementById(
        "shellrewrite_disclaimer_legaldisclaimer_button_accept",
      ) as HTMLButtonElement;

      disclaimerButton?.click();
    }

    function observeForElement(elementId: string, callback: () => void): void {
      const rootElement = document.getElementById("root");

      if (!rootElement) {
        return;
      }

      const observer = new MutationObserver((mutationsList, observer) => {
        for (let mutation of mutationsList) {
          if (mutation.type === "childList") {
            const targetElement = document.getElementById(elementId);

            if (targetElement) {
              callback();
              observer.disconnect();
              return;
            }
          }
        }
      });

      observer.observe(rootElement, {
        childList: true,
        subtree: true,
      });
    }

    observeForElement(
      "shellrewrite_disclaimer_legaldisclaimer_button_accept",
      clickDisclaimer,
    );
  },
});
