import { defineFeature } from "./define";
import {
  dateFieldIds,
  futureDateFieldIds,
  placeholderOnlyDateFieldIds,
} from "@/portal/fields";

const shortcutStyle =
  "margin-left: 2px; height: 20px; transform: translateY(-1px);";

function formatDate(date: Date) {
  return date.toLocaleDateString("en-us", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function dateButton(
  field: HTMLInputElement,
  label: string,
  daysFromToday: number
) {
  const button = Object.assign(document.createElement("button"), {
    textContent: label,
    type: "button",
    tabIndex: field.tabIndex,
    className: "button button_hover", // the portal's own button classes
    style: shortcutStyle,
  });
  button.addEventListener("click", () => {
    const date = new Date();
    date.setDate(date.getDate() + daysFromToday);
    field.value = formatDate(date);
    // The portal reacts to typing (keyup) in some places and to change in
    // others; send both so it treats the value as if the user typed it.
    field.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  });
  return button;
}

/**
 * Adds an MM/DD/YYYY placeholder to a date field, plus a TODAY button and
 * either TOMORROW (forward-looking fields) or YESTERDAY.
 */
export function adjustDateField(dateFieldID: string) {
  const field = document.getElementById(dateFieldID) as HTMLInputElement | null;
  if (!field || field.disabled) return;

  field.placeholder = "MM/DD/YYYY";
  if (placeholderOnlyDateFieldIds.includes(dateFieldID)) return;

  const second = futureDateFieldIds.includes(dateFieldID)
    ? dateButton(field, "TOMORROW", 1)
    : dateButton(field, "YESTERDAY", -1);

  field.insertAdjacentElement("afterend", second);
  field.insertAdjacentElement("afterend", dateButton(field, "TODAY", 0));
}

export default defineFeature({
  id: "dateSelection",
  label: "Date shortcuts",
  description:
    "Adds TODAY and YESTERDAY (or TOMORROW) buttons beside date fields.",
  group: "fill",
  defaultEnabled: true,
  editsForm: true,
  run() {
    dateFieldIds.forEach(adjustDateField);
  },
});
