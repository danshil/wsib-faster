import { defineBackground } from "wxt/utils/define-background";
import { browser } from "wxt/browser";
import {
  setTelusSidePanel,
  focusTabAndEnableSidePanel,
  handleMessage,
} from "./scripts";
import { PORTAL, isPortalUrl } from "./config";

export default defineBackground({
  type: "module",
  main() {
    browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
    browser.storage.session.setAccessLevel({
      accessLevel: "TRUSTED_AND_UNTRUSTED_CONTEXTS",
    });

    // Not async: the side panel must open while the user's click still counts.
    browser.runtime.onMessage.addListener((message, sender, sendResponse) =>
      handleMessage(message, sender, sendResponse)
    );

    browser.runtime.onInstalled?.addListener(async () => {
      const telusTabs = await browser.tabs.query({
        url: PORTAL.MATCHES,
      });
      for (const tab of telusTabs) {
        if (tab.id) await setTelusSidePanel(tab.id, true);
      }
    });

    browser.tabs.onUpdated?.addListener(async (tabId, changeInfo) => {
      if (!changeInfo.url) return;

      await setTelusSidePanel(tabId, isPortalUrl(changeInfo.url));
    });

    browser.action.onClicked?.addListener(async () => {
      try {
        const [telusTab] = await browser.tabs.query({
          url: PORTAL.MATCHES,
        });

        if (telusTab) return await focusTabAndEnableSidePanel(telusTab);

        const [blankActiveTab] = await browser.tabs.query({
          active: true,
          lastFocusedWindow: true,
          url: PORTAL.NEW_TABS,
        });
        if (blankActiveTab?.id)
          return browser.tabs.update(blankActiveTab.id, {
            url: PORTAL.HOME,
          });

        const newTab = await browser.tabs.create({
          url: PORTAL.HOME,
        });
        if (newTab?.id) await setTelusSidePanel(newTab.id, true);
      } catch (error) {
        console.error("Error handling action click:", error);
      }
    });
  },
});
