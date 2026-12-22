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
    browser.runtime.onMessage.addListener((message, sender) => {
      handleMessage(message, sender);
    });

    browser.runtime.onInstalled?.addListener(async () => {
      const telusTabs = await browser.tabs.query({
        url: PORTAL.MATCHES,
      });
      for (const tab of telusTabs) {
        if (tab.id) await setTelusSidePanel(tab.id, true);
      }
    });

    browser.tabs.onUpdated?.addListener(async (tabId, changeInfo, tab) => {
      if (!changeInfo.status) return;

      // Chrome gives the address only for the portal's sites.
      await setTelusSidePanel(
        tabId,
        tab.url !== undefined && isPortalUrl(tab.url)
      );
    });

    browser.action.onClicked?.addListener(async (clickedTab) => {
      try {
        const [telusTab] = await browser.tabs.query({
          url: PORTAL.MATCHES,
        });

        if (telusTab) return await focusTabAndEnableSidePanel(telusTab);

        // Chrome hides the address of its own pages, even with `activeTab`:
        // a new or blank tab (or, rarely, one like Settings). Reuse it.
        if (clickedTab.id && !clickedTab.url)
          return await browser.tabs.update(clickedTab.id, {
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
