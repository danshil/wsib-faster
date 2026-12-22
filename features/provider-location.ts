import { defineFeature } from "./define";
import { loadActiveProfiles } from "@/shared/active-profiles";
import { onUseProfile, type ProfileKind } from "@/shared/profile-choice";
import autoFill from "@/utils/autoFill";
import { byDataElement, readFormId } from "@/portal/fields";
import { storageConfig } from "@/shared/storage";
import { boxFor, trackFilling } from "./filled";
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
 * page 4. The provider chosen last, on either page, is the form's; the other
 * page follows when it is opened. The FAF has them all on one page.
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

/** Records the form's provider, and that this page was filled from it. */
async function setForm8Provider(provider: string) {
  const id = readFormId();
  if (!id) return;
  const all = await storageConfig.form8Providers.getValue();
  const page = isForm8Page2() ? "page2" : "page4";
  await storageConfig.form8Providers.setValue({
    ...all,
    [id]: { ...all[id], provider, [page]: provider },
  });
}

/** Fills a page as it opens, without replacing what an earlier visit left. */
export async function fillFieldsFromStorage() {
  const active = await loadActiveProfiles();
  const known = await form8Provider();
  const formProvider = active.usableProviders.find(
    (p) => p.profileName === known?.provider
  );

  if (isForm8Page4()) {
    // Never from the last choice alone: it may be for another form.
    if (!known || !formProvider) return;
    if (known.page4 && known.page4 !== known.provider)
      replaceProvider(formProvider, active.providers);
    else fillFields(providerFieldValues(formProvider), { onlyBlank: true });
    return setForm8Provider(formProvider.profileName);
  }

  if (blankOnNewForm.some((suffix) => findField(suffix)?.value)) {
    if (!isForm8Page2()) return;
    if (!known) return recognizeForm8Provider();
    if (!formProvider || known.page2 === known.provider) return;
    replaceProvider(formProvider, active.providers);
    return setForm8Provider(formProvider.profileName);
  }

  const provider = formProvider ?? active.provider;
  // Without both a provider and a location there is nothing sensible to fill.
  if (!provider || !active.location) return;
  // This replaces the address the portal pre-filled.
  fillFields([
    ...providerFieldValues(provider),
    ...locationFieldValues(active.location),
  ]);
  if (isForm8Page2()) await setForm8Provider(provider.profileName);
}

function fillFields(values: FieldValues, { onlyBlank = false } = {}) {
  trackFilling(boxesOf(values), () => {
    for (const [suffix, value] of values) {
      const field = findField(suffix);
      if (!field || field.disabled || !fits(field, value)) continue;
      if (onlyBlank && field.value) continue;
      fill(field, fits(field, value));
    }
  });
}

const boxesOf = (values: FieldValues) =>
  values.flatMap(([suffix]) => {
    const field = findField(suffix);
    return field ? [boxFor(field)] : [];
  });

/**
 * Finds the provider of a form filled before Chrome restarted, by its invoice
 * and HST numbers. Page 4 may have been filled then too: assume it was, so
 * that a switch warns about it.
 */
async function recognizeForm8Provider() {
  const { provider, usableProviders } = await loadActiveProfiles();
  const id = readFormId();
  const found = [...(provider ? [provider] : []), ...usableProviders].find(
    (p) => (p.invoiceNum || p.hstNumber) && formHolds(providerFieldValues(p))
  )?.profileName;
  if (!id || !found) return;
  await storageConfig.form8Providers.setValue({
    ...(await storageConfig.form8Providers.getValue()),
    [id]: { provider: found, page2: found, page4: found },
  });
}

/** Switches the form to the provider or location the user just chose. */
async function switchProfile(kind: ProfileKind) {
  const active = await loadActiveProfiles();
  if (kind === "location") {
    if (active.location)
      replaceValues(
        locationFieldValues(active.location),
        active.locations.map(locationFieldValues)
      );
    return;
  }
  if (!active.provider) return;
  replaceProvider(active.provider, active.providers);
  if (isForm8Page2() || isForm8Page4())
    await setForm8Provider(active.provider.profileName);
  await updateNotice();
}

/** Says what does not match on this Form 8. */
async function updateNotice() {
  const messages: string[] = [];
  const known = await form8Provider();

  if (isForm8Page4()) {
    const { providers } = await loadActiveProfiles();
    const profile = providers.find((p) => p.profileName === known?.provider);
    const signature = findField("providerSignature")!.value.trim();
    if (!profile) {
      if (providers.length > 0 && !signature)
        messages.push(
          "This form's provider is not known. Choose it on the Health Professional page or in the side panel."
        );
    } else if (signature && signature !== profile.providerName.trim()) {
      messages.push(
        `The signature is not that of “${profile.profileName}”, this form's provider.`
      );
    }
  }
  if (known && known.page2 !== known.provider) {
    const previous = known.page2 ? `“${known.page2}”` : "another provider";
    messages.push(
      `The Health Professional page may still have the invoice and HST numbers of ${previous}. Open it before submitting, to change them to “${known.provider}”.`
    );
  }
  if (known?.page4 && known.page4 !== known.provider)
    messages.push(
      `The Treatment and RTW page may still have the signature and designation of “${known.page4}”. Open it before submitting, to change them to “${known.provider}”.`
    );
  showNotice("provider", messages);
}

const replaceProvider = (provider: Provider, saved: Provider[]) =>
  replaceValues(providerFieldValues(provider), saved.map(providerFieldValues));

/**
 * Puts a profile's values in the form, leaving nothing of the previous one
 * (`saved` holds those of every profile). Keeps what was typed: a value that
 * WSIB Faster did not fill and that is in none of the saved profiles.
 */
function replaceValues(values: FieldValues, saved: FieldValues[]) {
  trackFilling(boxesOf(values), () =>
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
    })
  );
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
