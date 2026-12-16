import { defineBackground } from "wxt/utils/define-background";
import { MatchPattern } from "wxt/utils/match-patterns";
import { browser } from "wxt/browser";
import {
  setTelusSidePanel,
  focusTabAndEnableSidePanel,
  handleMessage,
} from "./scripts";
import { URL } from "./config";

const TELUS_ORIGIN_MATCH_PATTERN = new MatchPattern(URL.TELUS_ORIGIN);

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
        url: URL.TELUS_ORIGIN,
      });
      for (const tab of telusTabs) {
        if (tab.id) await setTelusSidePanel(tab.id, true);
      }
    });

    browser.tabs.onUpdated?.addListener(async (tabId, changeInfo) => {
      if (!changeInfo.url) return;

      await setTelusSidePanel(
        tabId,
        TELUS_ORIGIN_MATCH_PATTERN.includes(changeInfo.url)
      );
    });

    browser.action.onClicked?.addListener(async () => {
      try {
        const [telusTab] = await browser.tabs.query({
          url: URL.TELUS_ORIGIN,
        });

        if (telusTab) return await focusTabAndEnableSidePanel(telusTab);

        const [blankActiveTab] = await browser.tabs.query({
          active: true,
          lastFocusedWindow: true,
          url: URL.NEW_TABS,
        });
        if (blankActiveTab?.id)
          return browser.tabs.update(blankActiveTab.id, {
            url: URL.PROVIDER_PORTAL,
          });

        const newTab = await browser.tabs.create({
          url: URL.PROVIDER_PORTAL,
        });
        if (newTab?.id) await setTelusSidePanel(newTab.id, true);
      } catch (error) {
        console.error("Error handling action click:", error);
      }
    });
  },
});
