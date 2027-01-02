import { browser, type Browser } from "wxt/browser";

export async function setTelusSidePanel(tabId: number, enabled: boolean) {
  try {
    await browser.sidePanel.setOptions({
      tabId,
      path: "telus-sidepanel.html",
      enabled,
    });
  } catch (error) {
    console.error("Error setting side panel options:", error);
  }
}

export async function focusTabAndEnableSidePanel(tab: Browser.tabs.Tab) {
  if (!tab.id) return;

  try {
    await browser.tabs.update(tab.id, { active: true });
    if (tab.windowId)
      await browser.windows.update(tab.windowId, { focused: true });
    await setTelusSidePanel(tab.id, true);
  } catch (error) {
    console.error("Error focusing tab and enabling side panel:", error);
  }
}

/**
 * Opens the side panel on `tabId`, or the settings page if Chrome refuses
 * (e.g. the panel is not enabled on that tab). Chrome only opens the panel
 * while handling a user's click, so call this before awaiting anything else.
 */
export async function openSidePanel(tabId: number) {
  try {
    await browser.sidePanel.open({ tabId });
  } catch (error) {
    console.warn("Could not open the side panel; opening settings.", error);
    await browser.runtime.openOptionsPage();
  }
}

/** Messages from the content script (profile-picker.ts, epic-paste.ts). */
export function handleMessage(
  message: unknown,
  sender: Browser.runtime.MessageSender
) {
  const tab = sender.tab;
  if (
    typeof message !== "object" ||
    message === null ||
    !("type" in message) ||
    tab?.id === undefined
  )
    return;
  if (message.type === "openSidePanel") void openSidePanel(tab.id);
  if (message.type === "openEpicHelp")
    // A new tab beside the form, so nothing typed there is lost.
    void browser.tabs.create({
      url: browser.runtime.getURL("/epic-help.html"),
      index: tab.index + 1,
      openerTabId: tab.id,
    });
}
