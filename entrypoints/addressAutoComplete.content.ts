import { setOptions, importLibrary } from "@googlemaps/js-api-loader";

/**
 * This content script runs in the MAIN world (the TELUS page's own JS
 * context), which is required to use the Google Maps JS API: the
 * PlaceAutocompleteElement widget attaches itself to window.google, and
 * an isolated-world content script (the default, more privileged world)
 * cannot see objects created by a <script> tag injected into the page.
 */
export default defineContentScript({
  matches: ["https://*.telushealth.com/*"],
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

    initAddressAutocomplete(apiKey).catch((error) => {
      console.error(
        "💊 WSIB faster: address autocomplete failed to load",
        error
      );
    });
  },
});

async function initAddressAutocomplete(apiKey: string) {
  const streetField = document.querySelector<HTMLInputElement>(
    'input[name="dataElements(street)"]'
  );
  if (!streetField || streetField.disabled) return;
  if (streetField.dataset.wsibAutocompleteAttached) return;
  streetField.dataset.wsibAutocompleteAttached = "true";

  setOptions({ key: apiKey });

  const { PlaceAutocompleteElement } = await importLibrary("places");

  const widget = new PlaceAutocompleteElement({
    includedRegionCodes: ["ca"],
  });
  widget.id = "wsib-faster-place-autocomplete";

  const addressText = document.querySelector(
    "#body > div:nth-child(8) > div > table > tbody > tr > td:nth-child(2) > form > table > tbody > tr:nth-child(4)"
  );
  addressText?.insertAdjacentElement("beforebegin", widget);

  widget.addEventListener(
    "gmp-select",
    async ({
      placePrediction,
    }: google.maps.places.PlacePredictionSelectEvent) => {
      const place = placePrediction.toPlace();
      await place.fetchFields({
        fields: ["addressComponents"],
      });
      applyAddressToForm(place.addressComponents ?? [], streetField);
    }
  );
}

function applyAddressToForm(
  components: google.maps.places.AddressComponent[],
  streetField: HTMLInputElement
) {
  const get = (type: string, useShort = false) => {
    const match = components.find((c) => c.types.includes(type));
    if (!match) return "";
    return useShort ? (match.shortText ?? "") : (match.longText ?? "");
  };

  const streetNumber = get("street_number");
  const route = get("route");
  const street = [streetNumber, route].filter(Boolean).join(" ");
  const city = get("locality") || get("postal_town") || get("sublocality");
  const postalCode = get("postal_code");
  const countryShort = get("country", true); // e.g. "CA"
  const provinceShort = get("administrative_area_level_1", true); // e.g. "ON"

  console.log(
    streetNumber,
    route,
    street,
    city,
    postalCode,
    countryShort,
    provinceShort
  );

  fillTextField(streetField, street);

  const cityField = document.querySelector('input[name="dataElements(city)"]');
  if (cityField) fillTextField(cityField, city);

  const postalCodeField = document.querySelector(
    'input[name="dataElements(postalCode)"]'
  );
  if (postalCodeField) fillTextField(postalCodeField, postalCode);

  const countrySelect = document.querySelector("select#countrySelectId");
  const provinceSelect = document.querySelector("select#provinceSelectId");

  const countryCode = countryShort === "US" ? "USA" : "CAN";
  if (countrySelect) {
    setSelectValue(countrySelect, countryCode);
    countrySelect.dispatchEvent(new Event("change", { bubbles: true }));
  }

  setTimeout(() => {
    if (provinceSelect) {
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
