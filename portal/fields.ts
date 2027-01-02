/**
 * Everything the extension knows about the portal's markup, in one place.
 *
 * The eProvider Reporting forms live in an iframe on hsmportal.telushealth.com
 * and name their inputs `dataElements(<name>)`. If the portal renames a field,
 * update it here; test/selectors.test.ts checks these against saved pages.
 */

/** `name` attribute of a form field: `dataElements(<suffix>)`. */
export const dataElement = (suffix: string) => `dataElements(${suffix})`;

/** CSS selector for a form field by its `dataElements(...)` suffix. */
export const byDataElement = (suffix: string) =>
  `[name="${dataElement(suffix)}"]`;

/**
 * Whether the page has a form field the user can change. Pages that show a
 * form for review (Submit Confirmation, a submitted form) disable them all.
 * The search page names its fields plainly, without `dataElements(...)`.
 */
export const hasEditableField = (doc: Document = document) =>
  ['[name^="dataElements("]', '[name="claimNumber"]', '[name="formType"]'].some(
    (field) =>
      doc.querySelector(`${field}:not([type="hidden"]):not(:disabled)`) !== null
  );

/** The Form ID shown above every page of a form, if there is one. */
export function readFormId(doc: Document = document) {
  const label = [...doc.querySelectorAll("td")].find(
    (cell) => cell.textContent?.trim() === "Form ID:"
  );
  return label?.nextElementSibling?.textContent?.trim() || undefined;
}

/**
 * Values filled in when a field is empty: [field name, value].
 * Keep each country before its province: choosing a country runs the
 * portal's `triggerProvinceChange`, which empties and refills the province
 * list, so a province set first would be wiped.
 */
export const defaultFieldValues: [string, string][] = [
  ["claimNumber", "NOCLAIM"],
  ["formType", "Form8"],
  [dataElement("countryCode"), "CAN"],
  [dataElement("province"), "ON"],
  [dataElement("workerCountryCode"), "CAN"],
  [dataElement("workerProvince"), "ON"],
  [dataElement("employerCountryCode"), "CAN"],
  [dataElement("employerProvince"), "ON"],
  [dataElement("followupAppointment"), "followupAppointment_AsNeeded"],
];

/** `id`s of the country `<select>`s (Canada and USA are moved to the top). */
export const countrySelectIds = [
  "countrySelectId",
  "workerCountrySelectId",
  "employerCountrySelectId",
  "providerCountrySelectId",
];

/**
 * Form 8 "Worker Functional Abilities". Each has two checkboxes:
 * `dataElements(ability<Name>AbleTo)` and `dataElements(ability<Name>UnableTo)`.
 */
export const functionalAbilities = [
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

/** `id`s of date inputs (MM/DD/YYYY). */
export const dateFieldIds = [
  "dateOfBirth",
  "accidentDT",
  "serviceDate",
  "RTWResumeDutiesStartDate",
  "RTWModifiedDutiesStartDate",
  "nextAppointmentDT",
  "refAppointmentDate",
  "assessmentDate",
  "dateOfAccident",
  "discussionDT", // FAF: "If no, will be discussed on"
];

/** Date fields that look forward, so get TOMORROW instead of YESTERDAY. */
export const futureDateFieldIds = [
  "RTWResumeDutiesStartDate",
  "RTWModifiedDutiesStartDate",
  "nextAppointmentDT",
  "refAppointmentDate",
  "discussionDT",
];

/** Date fields that only get a placeholder, no shortcut buttons. */
export const placeholderOnlyDateFieldIds = ["dateOfBirth"];

/**
 * Free-text areas the portal limits only in JavaScript: its `check_length`
 * cuts the text to these lengths on keyup, mouseout and blur (see
 * docs/portal-scripts.md). WSIB Faster sets them as `maxlength` so the text
 * is never cut silently. `rows` is the height that fits the limit.
 */
export const textareaLimits: Record<
  string,
  { maxLength: number; rows: number; cols?: number }
> = {
  understandingDesc: { maxLength: 120, rows: 2 },
  diagnosis: { maxLength: 55, rows: 1, cols: 64 },
  treatmentPlanDetails: { maxLength: 90, rows: 1 },
};

/**
 * The worker's details on page 1, as named on each form: [Form 8, FAF].
 * The FAF does not ask for the sex.
 */
export const workerFields = {
  firstName: ["PatientFirstName"],
  lastName: ["PatientLastName"],
  dateOfBirth: ["dateOfBirth"],
  sex: ["sex"],
  phone: ["phoneNumber", "workerPhoneNumber"],
  street: ["street", "workerStreet"],
  city: ["city", "workerCity"],
  postalCode: ["postalCode", "workerPostalCode"],
  province: ["province", "workerProvince"],
};
