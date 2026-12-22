import { defineFeature } from "./define";
import { loadActiveProfiles } from "@/shared/active-profiles";
import { onUseProfile, type ProfileKind } from "@/shared/profile-choice";
import autoFill from "@/utils/autoFill";
import { byDataElement, readFormId } from "@/portal/fields";
import { storageConfig } from "@/shared/storage";
import { showNotice } from "./notice";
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

/**
 * Form 8 has its provider's details on two pages, which open one at a time:
 * the invoice and HST numbers on page 2, the signature and designation on
 * page 4. So page 2 sets the provider, and page 4 follows it. The FAF has
 * them all on one page.
 */
const isForm8Page2 = () =>
  findField("invoiceNum") !== null && !findField("providerSignature");
const isForm8Page4 = () =>
  findField("providerSignature") !== null && !findField("invoiceNum");

/** What is known about this page's Form 8 (see `form8Providers`). */
export async function form8Provider() {
  const id = readFormId();
  return id ? (await storageConfig.form8Providers.getValue())[id] : undefined;
}

async function setForm8Provider(provider: string, page4?: string) {
  const id = readFormId();
  if (!id) return;
  await storageConfig.form8Providers.setValue({
    ...(await storageConfig.form8Providers.getValue()),
    [id]: { provider, page4 },
  });
}

/** Fills a page as it opens, without replacing what an earlier visit left. */
export async function fillFieldsFromStorage() {
  if (isForm8Page4()) return fillForm8Page4();

  const active = await loadActiveProfiles();
  const known = isForm8Page2() ? await form8Provider() : undefined;
  const provider =
    active.usableProviders.find((p) => p.profileName === known?.provider) ??
    active.provider;
  const { location } = active;
  // Without both a provider and a location there is nothing sensible to fill.
  if (!provider || !location) return;

  if (blankOnNewForm.some((suffix) => findField(suffix)?.value)) {
    if (isForm8Page2() && !known) await recognizeForm8Provider();
    return;
  }

  for (const [suffix, value] of [
    ...providerFieldValues(provider),
    ...locationFieldValues(location),
  ]) {
    const field = findField(suffix);
    if (!field || field.disabled || !fits(field, value)) continue;
    // This includes the address the portal pre-filled.
    fill(field, fits(field, value));
  }
  if (isForm8Page2())
    await setForm8Provider(provider.profileName, known?.page4);
}

/**
 * Finds the provider of a form filled before Chrome restarted, by its invoice
 * and HST numbers. Page 4 may have been filled then too: assume it was, so
 * that a switch warns about it.
 */
async function recognizeForm8Provider() {
  const { provider, usableProviders } = await loadActiveProfiles();
  const found = [...(provider ? [provider] : []), ...usableProviders].find(
    (p) => (p.invoiceNum || p.hstNumber) && formHolds(providerFieldValues(p))
  );
  if (found) await setForm8Provider(found.profileName, found.profileName);
}

/** Fills page 4 from the provider that page 2 uses, never from another. */
async function fillForm8Page4() {
  const { provider, page4 } = (await form8Provider()) ?? {};
  const { usableProviders, providers } = await loadActiveProfiles();
  const profile = usableProviders.find((p) => p.profileName === provider);
  if (!profile) return;

  if (page4 && page4 !== provider) {
    // Page 2 was switched since: replace the previous provider's details.
    replaceValues(
      providerFieldValues(profile),
      providers.map(providerFieldValues)
    );
  } else {
    for (const [suffix, value] of providerFieldValues(profile)) {
      const field = findField(suffix);
      if (!field || field.disabled || field.value || !fits(field, value))
        continue;
      fill(field, fits(field, value));
    }
  }
  await setForm8Provider(profile.profileName, profile.profileName);
}

/** Switches the form to the provider or location the user just chose. */
async function switchProfile(kind: ProfileKind) {
  const active = await loadActiveProfiles();
  if (kind === "location") {
    if (!active.location) return;
    replaceValues(
      locationFieldValues(active.location),
      active.locations.map(locationFieldValues)
    );
    return;
  }

  if (!active.provider) return;
  const { profileName } = active.provider;
  const known = await form8Provider();
  if (isForm8Page4() && known?.provider !== profileName) {
    await updateNotice({ refused: true });
    return;
  }
  replaceValues(
    providerFieldValues(active.provider),
    active.providers.map(providerFieldValues)
  );
  if (isForm8Page2()) await setForm8Provider(profileName, known?.page4);
  await updateNotice();
}

/**
 * Says what does not match on this Form 8. `refused` is for a provider chosen
 * on page 4, where it cannot be switched.
 */
async function updateNotice({ refused = false } = {}) {
  const messages: string[] = [];
  const known = await form8Provider();

  if (isForm8Page4()) {
    const { providers } = await loadActiveProfiles();
    const profile = providers.find((p) => p.profileName === known?.provider);
    const signature = findField("providerSignature")!.value.trim();
    if (!profile) {
      if (providers.length > 0 && (refused || !signature))
        messages.push(
          "Choose this form's provider on the Health Professional page. This page is then filled in to match."
        );
    } else {
      if (refused)
        messages.push(
          `This form uses “${profile.profileName}”. To change the provider, go to the Health Professional page.`
        );
      if (signature && signature !== profile.providerName.trim())
        messages.push(
          `The signature is not that of “${profile.profileName}”, the provider on the Health Professional page.`
        );
    }
  } else if (known?.page4 && known.page4 !== known.provider) {
    messages.push(
      `The Treatment and RTW page may still have the signature and designation of “${known.page4}”. Open it before submitting, to change them to “${known.provider}”.`
    );
  }
  showNotice(messages);
}

/**
 * Puts a profile's values in the form, leaving nothing of the previous one
 * (`saved` holds those of every profile). Keeps what was typed: a value that
 * WSIB Faster did not fill and that is in none of the saved profiles.
 */
function replaceValues(values: FieldValues, saved: FieldValues[]) {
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
    if (findField("invoiceNum") || findField("providerSignature")) {
      onUseProfile(switchProfile);
      // Awaited, so that the bar (features/profile-picker.ts) sees the result.
      await fillFieldsFromStorage();
    }
    await updateNotice();
    if (isForm8Page4())
      findField("providerSignature")!.addEventListener("change", () =>
        updateNotice()
      );
  },
});
