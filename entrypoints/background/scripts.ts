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
