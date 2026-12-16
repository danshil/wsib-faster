import { defineFeature } from "./define";

/** Prefix for every id inside a copy, so the portal's ids stay unique. */
const COPY_ID_PREFIX = "wsib-faster-top-";

/**
 * Copies the portal's navigation (Previous, Save, Next…) above the form.
 *
 * The copy keeps the inline handlers and access keys, so its buttons work
 * like the originals. Its ids are prefixed, so the portal's
 * `getElementById` calls (e.g. `disableButtons()` while it saves) still find
 * its own buttons; the copy then follows their `disabled` state.
 *
 * @param selector - The navigation to copy: `#id` or a CSS selector.
 * @param newId - The id for the copy itself (its children are prefixed).
 */
export function doubleNavigation(selector: string, newId?: string) {
  const lowerNavigation = selector.startsWith("#")
    ? document.getElementById(selector.substring(1))
    : document.querySelector(selector);
  const parent = lowerNavigation?.parentElement;
  if (!lowerNavigation || !parent) return;

  const upperNavigation = lowerNavigation.cloneNode(
    true
  ) as typeof lowerNavigation;

  for (const element of upperNavigation.querySelectorAll("[id]")) {
    element.id = COPY_ID_PREFIX + element.id;
  }
  if (newId) upperNavigation.id = newId;
  else if (upperNavigation.id)
    upperNavigation.id = COPY_ID_PREFIX + upperNavigation.id;

  if (selector === "#footerUp") {
    const prevSibling = lowerNavigation.previousElementSibling;
    if (!prevSibling) return;
    parent.insertBefore(upperNavigation, prevSibling);
  } else if (selector === "body > form > div > table:nth-child(3)") {
    parent.insertBefore(upperNavigation, parent.firstChild);
  } else {
    return;
  }

  mirrorDisabled(lowerNavigation, upperNavigation);
}

/** Keeps each control in `copy` as enabled or disabled as its original. */
function mirrorDisabled(original: Element, copy: Element) {
  // The copy is a clone, so elements pair up in document order.
  const originals = original.querySelectorAll("*");
  const copies = copy.querySelectorAll("*");
  const copyOf = new Map<Node, Element>();
  originals.forEach((element, i) => copyOf.set(element, copies[i]!));

  new MutationObserver((mutations) => {
    for (const { target } of mutations) {
      const twin = copyOf.get(target);
      if (twin && "disabled" in twin && "disabled" in target) {
        twin.disabled = target.disabled;
      }
    }
  }).observe(original, {
    subtree: true,
    attributes: true,
    attributeFilter: ["disabled"],
  });
}

export default defineFeature({
  id: "doubleNavigation",
  label: "Navigation buttons above the form",
  description:
    "Repeats Previous, Save, Next and the other form buttons at the top.",
  group: "page",
  defaultEnabled: true,
  run() {
    // The copies keep the portal's inline handlers and access keys but not
    // its ids: the portal looks its buttons up by id (to disable them while
    // saving), so the ids must stay on its own buttons.
    doubleNavigation("#footerUp", "footerDown");
    doubleNavigation("body > form > div > table:nth-child(3)");
  },
});
