/**
 * Puts a value into a portal form field (by its `name`) and fires `change`
 * so the portal's own scripts react as if the user had chosen it.
 *
 * `overwrite` is required on purpose: say at each call whether the value
 * should replace what is already in the field (`true`, e.g. the user's chosen
 * profile) or only fill an empty field (`false`, e.g. a suggested default).
 * Disabled fields are never touched.
 */
export default function autoFill(
  nodeName: string,
  replacementValue: string,
  { overwrite }: { overwrite: boolean }
) {
  const field = document.querySelector<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  >(`[name="${nodeName}"]`);
  if (!field || field.disabled) return;
  if (field.value && !overwrite) return;
  field.value = replacementValue;
  field.dispatchEvent(new Event("change", { bubbles: true }));
}
