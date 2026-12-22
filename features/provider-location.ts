import { defineFeature } from "./define";
import { loadActiveProfiles } from "@/shared/active-profiles";
import { onUseProfile, type ProfileKind } from "@/shared/profile-choice";
import autoFill from "@/utils/autoFill";
import { byDataElement } from "@/portal/fields";
import type { Location, Provider } from "@/shared/schemas";

type FieldValues = [suffix: string, value: string | undefined][];

/**
 * The portal fields filled from a provider or location profile, as
 * [`dataElements(...)` suffix, value]. Form 8 and FAF name the same
 * fields differently, so both sets are listed; only those on the page are filled.
 */
export const providerFieldValues = (provider: Provider): FieldValues => {
  const { designation } = provider;
  return [
    ["invoiceNum", provider.invoiceNum],
    ["HSTRegistrationNumber", provider.hstNumber],
    // Neither form lists "Other"; the FAF has a free-text box for it.
    [
      "standardDesignation",
      designation && `standardDesignation_${designation}`,
    ],
    ["designation", designation && `designation_${designation}`],
    [
      "designationOther",
      designation === "Other" ? provider.otherDesignation : undefined,
    ],
    ["providerSignature", provider.providerName],
  ];
};

/** Each country comes before its province: choosing it resets the province. */
export const locationFieldValues = (location: Location): FieldValues => {
  // Only a Canadian address is assumed to be in Ontario when no province
  // was saved; a US address without a state is left for the user to choose.
  const province =
    location.province || (location.country === "CAN" ? "ON" : undefined);
  return [
    ["provStreet", location.streetAddress],
    ["provCity", location.city],
    ["provCountryCode", location.country],
    ["provProvince", province],
    ["provPostalCode", location.postalCode],
    ["provPhoneNumber", location.phoneNumber],
    ["provFaxNumber", location.faxNumber],
    ["providerStreet", location.streetAddress],
    ["providerCity", location.city],
    ["providerCountryCode", location.country],
    ["providerProvince", province],
    ["providerPostalCode", location.postalCode],
    ["providerPhone", location.phoneNumber],
    ["providerFax", location.faxNumber],
  ];
};

/** The address changes as a whole: parts of two never belong together. */
const isAddress = (suffix: string) =>
  /^prov(ider)?(Street|City|CountryCode|Province|PostalCode)$/.test(suffix);

/**
 * Blank on a new form's Health Professional page, where the portal fills in
 * only the name and address (docs/portal-scripts.md). If one holds something,
 * the page was filled before.
 */
const blankOnNewForm = [
  "invoiceNum",
  "HSTRegistrationNumber",
  "provPhoneNumber",
  "provFaxNumber",
  "providerPhone",
  "providerFax",
];

type Field = HTMLInputElement | HTMLSelectElement;

const findField = (suffix: string) =>
  document.querySelector<Field>(byDataElement(suffix));

/** What `field` can hold of `value`: nothing, for a menu without that option. */
const fits = (field: Field, value = "") =>
  field instanceof HTMLSelectElement &&
  ![...field.options].some((option) => option.value === value)
    ? ""
    : value;

/** What WSIB Faster last put in each field of this page. */
const filled = new WeakMap<Field, string>();

function fill(field: Field, value: string) {
  filled.set(field, value);
  autoFill(field.name, value, { overwrite: true });
}

/** Fills a page as it opens, without replacing what an earlier visit left. */
export async function fillFieldsFromStorage() {
  const { provider, location } = await loadActiveProfiles();
  // Without both a provider and a location there is nothing sensible to fill.
  if (!provider || !location) return;

  const isHealthProfessionalPage = findField("invoiceNum") !== null;
  if (blankOnNewForm.some((suffix) => findField(suffix)?.value)) return;

  for (const [suffix, value] of [
    ...providerFieldValues(provider),
    ...locationFieldValues(location),
  ]) {
    const field = findField(suffix);
    if (!field || field.disabled || !fits(field, value)) continue;
    // On a new form, the profile replaces the address the portal pre-filled.
    if (field.value && !isHealthProfessionalPage) continue;
    fill(field, fits(field, value));
  }
}

/**
 * Switches the form to the provider or location the user just chose, leaving
 * nothing of the previous one. Keeps what was typed: a value that WSIB Faster
 * did not fill and that is in none of the saved profiles.
 */
async function switchProfile(kind: ProfileKind) {
  const active = await loadActiveProfiles();
  let values: FieldValues;
  let saved: FieldValues[];
  if (kind === "provider") {
    if (!active.provider) return;
    values = providerFieldValues(active.provider);
    saved = active.providers.map(providerFieldValues);
  } else {
    if (!active.location) return;
    values = locationFieldValues(active.location);
    saved = active.locations.map(locationFieldValues);
  }

  values.forEach(([suffix, value], i) => {
    const field = findField(suffix);
    if (!field || field.disabled) return;
    const current = field.value;
    const wasTyped =
      current &&
      current !== filled.get(field) &&
      !saved.some((profile) => profile[i]?.[1] === current);
    if (wasTyped && !isAddress(suffix)) return;
    fill(field, fits(field, value));
  });
}

/** Whether this page's fields hold exactly `values`. */
export const formHolds = (values: FieldValues) =>
  values.every(([suffix, value]) => {
    const field = findField(suffix);
    return !field || field.value === fits(field, value);
  });

export default defineFeature({
  id: "fillProviderLocation",
  label: "Fill in provider and location details",
  description:
    "Uses the profiles chosen in the side panel or on the form page.",
  group: "fill",
  defaultEnabled: true,
  editsForm: true,
  async run() {
    if (!findField("invoiceNum") && !findField("providerSignature")) return;
    onUseProfile(switchProfile);
    // Awaited, so that the bar (features/profile-picker.ts) sees the result.
    await fillFieldsFromStorage();
  },
});
