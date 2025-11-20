export default function autoFill(
  nodeName: string,
  replacementValue: string,
  overwrite: boolean = true
) {
  const field = document.querySelector<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  >(`[name="${nodeName}"]`);
  if (field && (!field.value || overwrite) && !field.disabled) {
    field.value = replacementValue;
    field.dispatchEvent(new Event("change", { bubbles: true }));
  }
}
