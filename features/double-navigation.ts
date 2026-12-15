import { defineFeature } from "./define";

/**
 * Duplicates the navigation element on the page.
 * @param selector - The CSS selector for the navigation element to duplicate.
 * @param newSelector - The new ID for the duplicated navigation element.
 */
export function doubleNavigation(selector: string, newSelector?: string) {
  const lowerNavigation = selector.startsWith("#")
    ? document.getElementById(selector.substring(1))
    : document.querySelector(selector);
  if (!lowerNavigation) return;

  const parent = lowerNavigation?.parentElement;

  if (!parent) return;

  const upperNavigation = lowerNavigation.cloneNode(
    true
  ) as typeof lowerNavigation;

  if (newSelector) {
    upperNavigation.setAttribute("id", newSelector);
  }

  if (selector === "#footerUp") {
    const prevSibling = lowerNavigation.previousElementSibling;
    if (prevSibling) {
      parent.insertBefore(upperNavigation, prevSibling);
    }
  } else if (selector === "body > form > div > table:nth-child(3)") {
    parent.insertBefore(upperNavigation, parent.firstChild);
  }
}

export default defineFeature({
  id: "doubleNavigation",
  label: "Navigation buttons above the form",
  description:
    "Repeats Previous, Save, Next and the other form buttons at the top.",
  group: "page",
  defaultEnabled: true,
  run() {
    // The copies are deliberate exact clones (same ids, accesskeys and inline
    // handlers) so the portal's own JavaScript treats them like the originals.
    doubleNavigation("#footerUp", "#footerDown");
    doubleNavigation("body > form > div > table:nth-child(3)");
  },
});
