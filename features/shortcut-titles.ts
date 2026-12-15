import { defineFeature } from "./define";

/**
 * Adds a title attribute to elements with an accesskey attribute to show the shortcut.
 */
export function addTitleForShortcutsToAccessKeys() {
  const accessKeyElement =
    document.querySelectorAll<HTMLElement>("[accesskey]");
  if (accessKeyElement) {
    accessKeyElement.forEach((element) => {
      const key = element.getAttribute("accesskey");
      if (key) {
        element.title = `Alt + ${key.toUpperCase()}`;
      }
    });
  }
}

export default defineFeature({
  id: "shortcutsTitle",
  label: "Show keyboard shortcuts",
  description: "Shows each portal button’s shortcut when you point at it.",
  group: "page",
  defaultEnabled: true,
  run: addTitleForShortcutsToAccessKeys,
});
