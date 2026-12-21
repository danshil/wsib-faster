import { defineFeature } from "./define";
import { countrySelectIds } from "@/portal/fields";

/**
 * Moves the "Canada" and "USA" options to the top of a select element.
 * @param selectionId - The ID of the select element.
 */
export function changeCountrySelections(selectionId: string) {
  const countrySelect = document.getElementById(
    selectionId
  ) as HTMLSelectElement | null;

  if (!countrySelect || countrySelect.disabled) return;

  const usaOption = countrySelect.querySelector('option[value="USA"]');
  const canadaOption = countrySelect.querySelector('option[value="CAN"]');
  const firstOption = countrySelect?.options[0];

  if (!usaOption || !canadaOption || !firstOption) return;

  countrySelect.insertBefore(usaOption, firstOption.nextSibling);
  countrySelect.insertBefore(canadaOption, usaOption);
}

export default defineFeature({
  id: "countrySelection",
  label: "Canada and the USA first",
  description: "Moves both to the top of country lists.",
  group: "fill",
  defaultEnabled: true,
  editsForm: true,
  run() {
    countrySelectIds.forEach(changeCountrySelections);
  },
});
