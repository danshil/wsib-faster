import { defineFeature } from "./define";

export function notifyIfInvalidCharacters() {
  const textareas = document.querySelectorAll(
    'textarea, input[type="text"], input:not([type])'
  );

  textareas.forEach((area) =>
    area.addEventListener("input", () => {
      if (/[<>&]/.test(area.value)) {
        area.setCustomValidity("Characters <, >, and & are not allowed.");
        area.style.backgroundColor = "pink";
      } else {
        area.setCustomValidity("");
        // Clear only our highlight, so the portal's own styles (such as the
        // grey of disabled fields) show again.
        area.style.backgroundColor = "";
      }
      area.reportValidity();
    })
  );
}

export default defineFeature({
  id: "notifyIfInvalidCharacters",
  label: "Warn about <, > and &",
  description:
    "The portal rejects these characters; a field turns pink as you type one.",
  group: "page",
  defaultEnabled: true,
  editsForm: true,
  run: notifyIfInvalidCharacters,
});
