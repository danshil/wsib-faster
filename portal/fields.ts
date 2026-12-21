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
 */
export const hasEditableField = (doc: Document = document) =>
  doc.querySelector(
    '[name^="dataElements("]:not([type="hidden"]):not(:disabled)'
  ) !== null;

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

/** FAF: the employer's address, as `dataElements(...)` suffixes. */
export const employerAddressFields = {
  street: "employerStreet",
  city: "employerCity",
  country: "employerCountryCode",
  province: "employerProvince",
  postalCode: "employerPostalCode",
};

/** The patient's postal code, country and province: Form 8, then the FAF. */
export const patientAddressFields = [
  { postalCode: "postalCode", country: "countryCode", province: "province" },
  {
    postalCode: "workerPostalCode",
    country: "workerCountryCode",
    province: "workerProvince",
  },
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
