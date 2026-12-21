import { defineFeature } from "./define";

/** Chrome's access-key shortcut, e.g. "Alt + S" ("Control + Option + S" on a Mac). */
export function shortcutLabel(key: string, isMac: boolean) {
  return `${isMac ? "Control + Option" : "Alt"} + ${key.toUpperCase()}`;
}

function isMac() {
  const { userAgentData } = navigator as Navigator & {
    userAgentData?: { platform: string };
  };
  return /mac/i.test(userAgentData?.platform ?? navigator.platform);
}

/**
 * Shows each portal button's keyboard shortcut (its `accesskey`) when the
 * pointer rests on it.
 */
export function addTitleForShortcutsToAccessKeys() {
  const mac = isMac();
  for (const element of document.querySelectorAll<HTMLElement>("[accesskey]")) {
    const key = element.getAttribute("accesskey");
    if (key) element.title = shortcutLabel(key, mac);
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
