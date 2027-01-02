import { defineFeature } from "./define";

type TextField = HTMLInputElement | HTMLTextAreaElement;

export const withAnd = (text: string) =>
  text.replace(/ ?& ?/g, " and ").replace(/^ and /, "and ");

/**
 * Changes "&" to "and". Returns true if that added the space before the caret,
 * and does nothing if the longer text would not fit.
 */
function replaceAmpersands(field: TextField) {
  const { value, maxLength } = field;
  const text = withAnd(value);
  if (text === value || (maxLength >= 0 && text.length > maxLength))
    return false;

  const caret = field.selectionStart ?? value.length;
  const after = value.slice(caret);
  const position = text.length - after.length;
  // A space the user already had after the "&" stays after the caret.
  const spaceAdded = value[caret - 1] === "&" && !after.startsWith(" ");
  field.value = text;
  field.setSelectionRange(position, position);
  // Setting the value by script fires neither: tell the character counter
  // and the portal.
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
  return spaceAdded;
}

export function notifyIfInvalidCharacters() {
  const fields = document.querySelectorAll(
    'textarea, input[type="text"], input:not([type])'
  );

  fields.forEach((field) => {
    let spaceAdded = false;
    field.addEventListener("beforeinput", (event) => {
      // "Nurse & PSW" as typed: the space after "and" is already there.
      if (spaceAdded && (event as InputEvent).data === " ")
        event.preventDefault();
      spaceAdded = false;
    });
    field.addEventListener("input", () => {
      spaceAdded = replaceAmpersands(field);
      if (/[<>&]/.test(field.value)) {
        field.setCustomValidity("Characters <, >, and & are not allowed.");
        field.style.backgroundColor = "pink";
      } else {
        field.setCustomValidity("");
        // Clear only our highlight, so the portal's own styles (such as the
        // grey of disabled fields) show again.
        field.style.backgroundColor = "";
      }
      field.reportValidity();
    });
  });
}

export default defineFeature({
  id: "notifyIfInvalidCharacters",
  label: "Change & to and, warn about < and >",
  description:
    "The portal rejects these characters. & becomes “and” as you type; a field turns pink for < and >, or if “and” doesn't fit.",
  group: "page",
  defaultEnabled: true,
  editsForm: true,
  run: notifyIfInvalidCharacters,
});
