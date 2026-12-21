import { defineFeature } from "./define";
import { byDataElement, functionalAbilities } from "@/portal/fields";

const checkbox = (ability: string, answer: "AbleTo" | "UnableTo") =>
  document.querySelector<HTMLInputElement>(
    `input[type="checkbox"]${byDataElement(`ability${ability}${answer}`)}`
  );

/**
 * Answers every worker functional ability with "Able to". Uses `click()` so
 * the portal's own handlers run, untick "Not able to" first where needed,
 * and skip abilities the portal has disabled.
 */
export function selectAbleToForAll() {
  for (const ability of functionalAbilities) {
    const able = checkbox(ability, "AbleTo");
    const unable = checkbox(ability, "UnableTo");
    if (!able || able.disabled || unable?.disabled) continue;
    if (unable?.checked) unable.click();
    if (!able.checked) able.click();
  }
}

/**
 * Adds a "Select 'Able to' for all" button beside the "Worker Functional
 * Abilities" heading. The answers are mandatory, so the clinician still makes
 * the choice, in one click instead of twelve.
 */
export function addAbleToAllButton() {
  const grid = functionalAbilities
    .map((ability) => checkbox(ability, "AbleTo"))
    .find(Boolean)
    ?.closest("table");
  if (!grid || document.getElementById("wsib-faster-able-to-all")) return;

  const button = Object.assign(document.createElement("button"), {
    id: "wsib-faster-able-to-all",
    type: "button",
    textContent: "Select 'Able to' for all",
    className: "button button_hover",
    style: "width: auto; margin: 4px 0;",
  });
  button.addEventListener("click", selectAbleToForAll);

  // The heading cell sits just before the cell holding the checkbox grid.
  const heading = grid.parentElement?.previousElementSibling;
  if (heading) {
    heading.append(document.createElement("br"), button);
  } else {
    grid.before(button);
  }
}

export default defineFeature({
  id: "ableToAllButton",
  label: "“Able to” for all",
  description:
    "Adds a button that answers every worker functional ability with “Able to”.",
  group: "fill",
  defaultEnabled: true,
  editsForm: true,
  run: addAbleToAllButton,
});
