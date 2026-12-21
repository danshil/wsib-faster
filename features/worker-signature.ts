import { defineFeature } from "./define";
import autoFill from "@/utils/autoFill";
import { byDataElement, dataElement } from "@/portal/fields";
import toCapitalize from "@/utils/toCapitalize";

/** The value beside a bold "Label:" cell in the page's claim header. */
function headerValue(label: string) {
  const cell = [
    ...document.querySelectorAll<HTMLElement>("td.defaulttext_bold"),
  ].find((td) => td.textContent?.trim() === label);
  return cell?.nextElementSibling?.textContent?.trim() ?? "";
}

/** The worker's name from the claim header, as "First Last". */
export function workerName() {
  const first = headerValue("First Name:");
  const last = headerValue("Last Name:");
  if (!first || !last) return "";
  return `${toCapitalize(first)} ${toCapitalize(last)}`;
}

/**
 * Adds a "Sign" button after "Enter worker name if signature provided".
 * Signing stays a deliberate act: nothing is filled until it is clicked.
 */
export function addSignButton() {
  const field = document.querySelector<HTMLInputElement>(
    byDataElement("workerSigned")
  );
  if (!field || field.disabled || !workerName()) return;
  if (document.getElementById("wsib-faster-sign")) return;

  const button = Object.assign(document.createElement("button"), {
    id: "wsib-faster-sign",
    type: "button",
    textContent: "Sign",
    title: `Fill in “${workerName()}”`,
    className: "button button_hover",
    style: "width: auto; margin-left: 4px;",
  });
  button.addEventListener("click", () =>
    autoFill(dataElement("workerSigned"), workerName(), { overwrite: true })
  );
  field.after(button);
}

export default defineFeature({
  id: "autoSign",
  label: "Sign button for the worker",
  description:
    "Adds a button that fills in the worker’s name as their signature.",
  group: "fill",
  defaultEnabled: true,
  editsForm: true,
  run: addSignButton,
});
