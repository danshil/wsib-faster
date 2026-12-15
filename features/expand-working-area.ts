import { defineFeature } from "./define";

/**
 * Expands the working area of the page by removing height restrictions.
 */
export function expandWorkingArea() {
  const el =
    document.getElementById("footerUp")?.previousElementSibling
      ?.firstElementChild;
  if (el) {
    el.removeAttribute("style");
    const body = document.querySelector("body");
    if (body) body.style.paddingBottom = "0px";
    return;
  }
  const submiteEl = document.querySelector('form[name="formsBaseForm"] > div');
  if (submiteEl) {
    submiteEl.style.height = "75vh";
    return;
  }
}

export default defineFeature({
  id: "expandWorkingArea",
  label: "Taller form area",
  description: "Uses more of the window for the form.",
  group: "page",
  defaultEnabled: true,
  run: expandWorkingArea,
});
