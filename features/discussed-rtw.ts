import { defineFeature } from "./define";

/**
 * Clicks the "Yes" radio button for the "Discussed RTW" question if it's not already checked.
 */
export function clickDiscussedRTWRadioButtons() {
  const radioButtonDiscussYes = document.querySelector(
    'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_yes"]'
  );

  const radioButtonDiscussNo = document.querySelector(
    'input[name="dataElements(rtwDiscuss)"][value="rtwDiscuss_no"]'
  );

  if (
    radioButtonDiscussYes &&
    radioButtonDiscussNo &&
    !radioButtonDiscussYes.checked &&
    !radioButtonDiscussNo.checked &&
    !radioButtonDiscussYes.disabled &&
    !radioButtonDiscussNo.disabled
  ) {
    radioButtonDiscussYes.click();
  }
}

export default defineFeature({
  id: "discussedRTW",
  label: "Answer “discussed return to work” with Yes",
  description: "On Form 8, when the question has not been answered.",
  group: "fill",
  defaultEnabled: true,
  run: clickDiscussedRTWRadioButtons,
});
