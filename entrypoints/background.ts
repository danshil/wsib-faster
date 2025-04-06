const PROVIDER_PORTAL_URL = "https://providerportal.telushealth.com/";
const TELUS_ORIGIN_URL_PATTERN = "https://*.telushealth.com/*";
const TELUS_ORIGIN_MATCH_PATTERN = new MatchPattern(TELUS_ORIGIN_URL_PATTERN);

/**
 * Sets the TELUS side panel for a specific tab
 */
async function setTelusSidePanel(tabId: number, enabled: boolean) {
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

/**
 * Focuses on a tab and enables the TELUS side panel
 */
async function focusTabAndEnableSidePanel(tab: chrome.tabs.Tab) {
  if (!tab.id) return;

  try {
    await browser.tabs.update(tab.id, { active: true });
    if (tab.windowId) {
      await browser.windows.update(tab.windowId, { focused: true });
    }
    await setTelusSidePanel(tab.id, true);
  } catch (error) {
    console.error("Error focusing tab and enabling side panel:", error);
  }
}

export default defineBackground(() => {
  browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  browser.storage.session.setAccessLevel({
    accessLevel: "TRUSTED_AND_UNTRUSTED_CONTEXTS",
  });

  browser.runtime.onInstalled.addListener(async (details) => {
    const telusTabs = await browser.tabs.query({
      url: TELUS_ORIGIN_URL_PATTERN,
    });
    for (const tab of telusTabs) {
      if (tab.id) {
        await setTelusSidePanel(tab.id, true);
      }
    }
  });

  browser.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
    if (!changeInfo.url) return;

    await setTelusSidePanel(
      tabId,
      TELUS_ORIGIN_MATCH_PATTERN.includes(changeInfo.url)
    );
  });

  browser.action.onClicked.addListener(async () => {
    try {
      const activeTabs = await browser.tabs.query({
        active: true,
        lastFocusedWindow: true,
      });
      const activeTab = activeTabs?.[0];

      if (
        activeTab?.id &&
        activeTab?.url &&
        TELUS_ORIGIN_MATCH_PATTERN.includes(activeTab.url)
      ) {
        return await setTelusSidePanel(activeTab.id, true);
      }

      const [anyTelusTab] = await browser.tabs.query({
        url: TELUS_ORIGIN_URL_PATTERN,
      });

      if (anyTelusTab) {
        return await focusTabAndEnableSidePanel(anyTelusTab);
      }

      const newTabUrls = [
        "chrome://newtab/",
        "edge://newtab/",
        "about:newtab",
        "about:blank",
      ];

      if (
        activeTab?.id &&
        (!activeTab?.url || newTabUrls.some((url) => activeTab.url === url))
      ) {
        return browser.tabs.update(activeTab.id, {
          url: PROVIDER_PORTAL_URL,
        });
      }

      const newTab = await browser.tabs.create({
        url: PROVIDER_PORTAL_URL,
      });
      if (newTab.id) {
        await setTelusSidePanel(newTab.id, true);
      }
    } catch (error) {
      console.error("Error handling action click:", error);
    }
  });
});
