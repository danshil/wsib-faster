/// <reference types="google.maps" />

import { setOptions, importLibrary } from "@googlemaps/js-api-loader";
import { defineContentScript } from "wxt/utils/define-content-script";
import { PORTAL } from "@/entrypoints/background/config";

/**
 * This content script runs in the MAIN world (the TELUS page's own JS
 * context), which is required to use the Google Maps JS API: the
 * PlaceAutocompleteElement widget attaches itself to window.google, and
 * an isolated-world content script (the default, more privileged world)
 * cannot see objects created by a <script> tag injected into the page.
 */
export default defineContentScript({
  matches: PORTAL.MATCHES,
  allFrames: true,
  world: "MAIN",
  async main() {
    const apiKey = import.meta.env.WXT_GOOGLE_PLACES;
    if (!apiKey) {
      console.warn(
        "💊 WSIB faster: WXT_GOOGLE_PLACES is not set in .env.local, skipping address autocomplete."
      );
      return;
    }

    setOptions({ key: apiKey });
    const { PlaceAutocompleteElement } = await importLibrary("places");

    // Different TELUS form pages name their address fields differently --
    // some have a single unprefixed address block, others have separate
    // worker/employer blocks. Each config below is tried independently and
    // silently no-ops if its street field isn't present on the current
    // page, so the same script handles all of these form variants.
    for (const config of ADDRESS_FIELD_CONFIGS) {
      initAddressAutocomplete(PlaceAutocompleteElement, config).catch(
        (error) => {
          console.error(
            `💊 WSIB faster: address autocomplete failed to load for "${config.key}"`,
            error
          );
        }
      );
    }
  },
});

interface AddressFieldConfig {
  /** Used only to make widget ids unique and for error messages. */
  key: string;
  streetSelector: string;
  citySelector: string;
  postalCodeSelector: string;
  countrySelectId: string;
  provinceSelectId: string;
}

const ADDRESS_FIELD_CONFIGS: AddressFieldConfig[] = [
  {
    key: "patient",
    streetSelector: 'input[name="dataElements(street)"]',
    citySelector: 'input[name="dataElements(city)"]',
    postalCodeSelector: 'input[name="dataElements(postalCode)"]',
    countrySelectId: "countrySelectId",
    provinceSelectId: "provinceSelectId",
  },
  {
    key: "worker",
    streetSelector: 'input[name="dataElements(workerStreet)"]',
    citySelector: 'input[name="dataElements(workerCity)"]',
    postalCodeSelector: 'input[name="dataElements(workerPostalCode)"]',
    countrySelectId: "workerCountrySelectId",
    provinceSelectId: "workerProvinceSelectId",
  },
  {
    key: "employer",
    streetSelector: 'input[name="dataElements(employerStreet)"]',
    citySelector: 'input[name="dataElements(employerCity)"]',
    postalCodeSelector: 'input[name="dataElements(employerPostalCode)"]',
    countrySelectId: "employerCountrySelectId",
    provinceSelectId: "employerProvinceSelectId",
  },
];

async function initAddressAutocomplete(
  PlaceAutocompleteElement: typeof google.maps.places.PlaceAutocompleteElement,
  config: AddressFieldConfig
) {
  const streetField = document.querySelector<HTMLInputElement>(
    config.streetSelector
  );
  if (!streetField || streetField.disabled) return;
  if (streetField.dataset.wsibAutocompleteAttached) return;
  streetField.dataset.wsibAutocompleteAttached = "true";

  const widget = new PlaceAutocompleteElement({
    includedRegionCodes: ["ca"],
    locationBias: { lat: 43.7315, lng: -79.7624 }, // Brampton, ON
  });
  widget.id = `wsib-faster-place-autocomplete-${config.key}`;
  widget.tabIndex = streetField.tabIndex;

  const addressLabelRow = streetField.closest("tr")?.previousElementSibling;
  addressLabelRow?.insertAdjacentElement("beforebegin", widget);

  widget.addEventListener("gmp-select", async ({ placePrediction }) => {
    const place = placePrediction.toPlace();
    await place.fetchFields({
      fields: ["addressComponents"],
    });
    applyAddressToForm(place.addressComponents ?? [], streetField, config);
  });
}

function applyAddressToForm(
  components: google.maps.places.AddressComponent[],
  streetField: HTMLInputElement,
  config: AddressFieldConfig
) {
  const get = (type: string, useShort = false) => {
    const match = components.find((c) => c.types.includes(type));
    if (!match) return "";
    return useShort ? (match.shortText ?? "") : (match.longText ?? "");
  };

  const streetNumber = get("street_number");
  const route = get("route");
  const subpremise = get("subpremise");
  const street = [
    [streetNumber, route].filter(Boolean).join(" "),
    subpremise && `#${subpremise}`,
  ]
    .filter(Boolean)
    .join(", ");
  const city = get("locality") || get("postal_town") || get("sublocality");
  const postalCode = get("postal_code");
  const countryShort = get("country", true); // e.g. "CA"
  const provinceShort = get("administrative_area_level_1", true); // e.g. "ON"

  fillTextField(streetField, street);

  const cityField = document.querySelector<HTMLInputElement>(
    config.citySelector
  );
  if (cityField) fillTextField(cityField, city);

  const postalCodeField = document.querySelector<HTMLInputElement>(
    config.postalCodeSelector
  );
  if (postalCodeField) fillTextField(postalCodeField, postalCode);

  const countrySelect = document.querySelector<HTMLSelectElement>(
    `select#${config.countrySelectId}`
  );
  const provinceSelect = document.querySelector<HTMLSelectElement>(
    `select#${config.provinceSelectId}`
  );

  const countryCode = countryShort === "CA" && "CAN";
  if (countrySelect && countryCode) {
    setSelectValue(countrySelect, countryCode);
    countrySelect.dispatchEvent(new Event("change", { bubbles: true }));
  }

  setTimeout(() => {
    if (provinceSelect && countryCode) {
      setSelectValue(provinceSelect, provinceShort || "ON");
      provinceSelect.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }, 0);
}

function fillTextField(field: HTMLInputElement, value: string) {
  if (!value) return;
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

function setSelectValue(select: HTMLSelectElement, value: string) {
  const hasOption = Array.from(select.options).some(
    (option) => option.value === value
  );
  if (hasOption) select.value = value;
}
