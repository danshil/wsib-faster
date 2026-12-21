import { defineFeature } from "./define";
import { textareaLimits } from "@/portal/fields";

export function fixTextboxes() {
  // 1. Text inputs: the portal sets `size` independently of `maxlength`
  //    (e.g. street is maxlength=30 but drawn 110 characters wide), so the box
  //    suggests far more room than it accepts. Size each box to its limit.
  document
    .querySelectorAll<HTMLInputElement>(
      'input[maxlength]:not([type]), input[type="text"][maxlength]'
    )
    .forEach((input) => {
      const max = input.maxLength;
      if (max <= 0) return;
      const fitted = max + 2; // a little slack: Verdana capitals are wide
      if (input.size > fitted) input.size = fitted;
    });

  // 2. Textareas: apply the known limits and show a live "n / max" counter.
  for (const [name, { maxLength, rows, cols }] of Object.entries(
    textareaLimits
  )) {
    const area = document.querySelector<HTMLTextAreaElement>(
      `textarea[name="dataElements(${name})"]`
    );
    if (!area) continue;
    area.maxLength = maxLength;
    area.rows = rows;
    if (cols) area.cols = cols;
    area.style.resize = "none";
    // Nothing to count on a box shown read-only for review.
    if (!area.disabled) addCharacterCounter(area, maxLength);
  }
}

function addCharacterCounter(area: HTMLTextAreaElement, max: number) {
  const counter = Object.assign(document.createElement("div"), {
    className: "smalltext",
  });
  counter.style.textAlign = "right";
  counter.style.width = `${area.offsetWidth || area.cols * 8}px`;
  const update = () => {
    const n = area.value.length;
    counter.textContent = `${n} / ${max}`;
    // Pre-filled (saved) text can already exceed a limit set after load.
    counter.style.color = n > max ? "red" : n >= max - 10 ? "#b35c00" : "";
  };
  area.addEventListener("input", update);
  area.insertAdjacentElement("afterend", counter);
  update();
}

export default defineFeature({
  id: "fixTextboxes",
  label: "Fit text boxes to their limits",
  description:
    "Sizes each box to what it accepts and counts characters in long answers.",
  group: "page",
  defaultEnabled: true,
  run: fixTextboxes,
});
