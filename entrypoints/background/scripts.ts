import { browser, type Browser } from "wxt/browser";
import { isAddressRequest } from "@/shared/address";
import { answerAddressRequest } from "./places";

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

/**
 * Messages from the content script (see features/profile-picker.ts and
 * features/employer-address.ts). Returns whether `sendResponse` will be
 * called later: Chrome then keeps the channel open.
 */
export function handleMessage(
  message: unknown,
  sender: Browser.runtime.MessageSender,
  sendResponse: (response: unknown) => void = () => {}
): boolean {
  if (isAddressRequest(message)) {
    void answerAddressRequest(message).then(sendResponse);
    return true;
  }

  const tabId = sender.tab?.id;
  if (
    typeof message === "object" &&
    message !== null &&
    "type" in message &&
    message.type === "openSidePanel" &&
    tabId !== undefined
  ) {
    void openSidePanel(tabId);
  }
  return false;
}
