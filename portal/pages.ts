/**
 * Which portal page this is, and the fields WSIB Faster uses on it, to notice
 * when the portal changes. Checked against the saved pages in
 * test/portal-change.test.ts.
 */
import { medicationFields } from "@/shared/medications";
import { byDataElement, functionalAbilities } from "./fields";

/** The version of each form that WSIB Faster was made for. */
const formVersions: Record<string, number> = { Form8: 3, FAF: 1 };

const fieldsOnPage: Record<string, string[]> = {
  "Form8 WORKER DETAILS": [
    "PatientFirstName",
    "PatientLastName",
    "street",
    "city",
    "countryCode",
    "province",
    "postalCode",
    "phoneNumber",
    "sex",
    "dateOfBirth",
  ],
  "Form8 HEALTH PROFESSIONAL": [
    "invoiceNum",
    "HSTRegistrationNumber",
    "serviceDate",
    "provStreet",
    "provCity",
    "provCountryCode",
    "provProvince",
    "provPostalCode",
    "provPhoneNumber",
    "provFaxNumber",
  ],
  "Form8 CLINICAL": ["understandingDesc", "diagnosis", "accidentDT"],
  "Form8 TREATMENT AND RTW": [
    "treatmentPlanDetails",
    ...[1, 2, 3, 4].flatMap((row) =>
      medicationFields.map(({ portal }) => `${portal}${row}`)
    ),
    "refAppointmentDate",
    "standardDesignation",
    "rtwDiscuss",
    "RTWResumeDutiesStartDate",
    "RTWModifiedDutiesStartDate",
    ...functionalAbilities.flatMap((ability) => [
      `ability${ability}AbleTo`,
      `ability${ability}UnableTo`,
    ]),
    "followupAppointment",
    "nextAppointmentDT",
    "workerSigned",
    "providerSignature",
  ],
  "FAF WORKER DETAILS": [
    "PatientFirstName",
    "PatientLastName",
    "workerPhoneNumber",
    "workerStreet",
    "workerCity",
    "workerPostalCode",
    "workerCountryCode",
    "workerProvince",
    "employerCountryCode",
    "employerProvince",
    "dateOfBirth",
    "dateOfAccident",
    "rtwDiscussion",
    "discussionDT",
  ],
  "FAF HEALTH PROFESSIONAL": [
    "invoiceNum",
    "designation",
    "designationOther",
    "providerSignature",
    "providerStreet",
    "providerCity",
    "providerCountryCode",
    "providerProvince",
    "providerPostalCode",
    "providerPhone",
    "providerFax",
  ],
  "FAF TREATMENT AND RTW": ["assessmentDate", "nextAppointmentDT"],
};

export interface PortalChange {
  /** From known words only: a title could one day hold a name. */
  page: string;
  missing: string[];
}

/**
 * What changed on this page since WSIB Faster was made: fields that are gone,
 * or a newer version of the form. Undefined if nothing did, or if the page is
 * not one listed here.
 */
export function findPortalChange(
  doc: Document = document
): PortalChange | undefined {
  const title = doc.title.replace(/\s+/g, " ").trim();
  if (title === "Search") {
    const missing = ["claimNumber", "formType"].filter(
      (name) => !doc.querySelector(`[name="${name}"]`)
    );
    return missing.length > 0 ? { page: title, missing } : undefined;
  }

  const [, form = "", version, name = ""] =
    /^(\w+) V(\d+) (.+)$/.exec(title) ?? [];
  const expectedVersion = formVersions[form];
  if (!expectedVersion || Number(version) < expectedVersion) return;

  const fields = fieldsOnPage[`${form} ${name}`];
  const missing = (fields ?? []).filter(
    (field) => !doc.querySelector(byDataElement(field))
  );
  if (missing.length === 0 && Number(version) === expectedVersion) return;
  return { page: `${form} V${version}${fields ? ` ${name}` : ""}`, missing };
}
