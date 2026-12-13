import { defineFeature } from "./define";
import { functionalAbilities } from "@/portal/fields";

/**
 * Clicks a radio button if it's not already checked.
 * @param abilityNodeSuffix - The suffix of the radio button's name attribute.
 */
export function clickRadioButton(abilityNodeSuffix: string) {
  const ableNode = `dataElements(ability${abilityNodeSuffix}AbleTo)`;
  const notAbleNode = `dataElements(ability${abilityNodeSuffix}UnableTo)`;
  const ableField = document.querySelector(
    `input[type="checkbox"][name="${ableNode}"]`
  );
  const notAbleField = document.querySelector(
    `input[type="checkbox"][name="${notAbleNode}"]`
  );
  if (
    !ableField?.checked &&
    !notAbleField?.checked &&
    !ableField?.disabled &&
    !notAbleField?.disabled
  ) {
    ableField?.click();
  }
}

export default defineFeature({
  id: "autoClickRadioButtons",
  label: "Auto-click 'Able to' for functional abilities if not checked",
  defaultEnabled: true,
  run() {
    functionalAbilities.forEach(clickRadioButton);
  },
});
