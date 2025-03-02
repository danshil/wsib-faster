import getCurrentTab from "@/utils/getCurrentTab";

const PROVIDER_PORTAL_URL = "https://providerportal.telushealth.com/";
const TELUS_ORIGIN_URL_PATTERN = "https://*.telushealth.com/*";
const TELUS_ORIGIN_MATCH_PATTERN = new MatchPattern(TELUS_ORIGIN_URL_PATTERN);

export default defineBackground(() => {
  browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  browser.storage.session.setAccessLevel({
    accessLevel: "TRUSTED_AND_UNTRUSTED_CONTEXTS",
  });

  browser.runtime.onInstalled.addListener(async () => {
    await browser.storage.session.clear();
    const activeTelusTab = await getCurrentTab(TELUS_ORIGIN_URL_PATTERN);

    if (activeTelusTab) {
      await browser.sidePanel.setOptions({
        tabId: activeTelusTab.id,
        path: "telus-sidepanel.html",
        enabled: true,
      });
    }
  });

  browser.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (!changeInfo.url) return;

    if (TELUS_ORIGIN_MATCH_PATTERN.includes(changeInfo.url)) {
      await browser.sidePanel.setOptions({
        tabId,
        path: "telus-sidepanel.html",
        enabled: true,
      });
    } else {
      await browser.sidePanel.setOptions({
        tabId,
        enabled: false,
      });
    }
  });

  browser.action.onClicked.addListener(async (tab) => {
    try {
      const telusTabs = await browser.tabs.query({
        url: TELUS_ORIGIN_URL_PATTERN,
      });

      const activeTelusTab = await getCurrentTab(TELUS_ORIGIN_URL_PATTERN);
      let firstTelusTab = null;
      
      if (activeTelusTab) {
        firstTelusTab = activeTelusTab;
      } else {
        firstTelusTab = telusTabs[0];
      }

      if (firstTelusTab?.id) {
        await browser.tabs.update(firstTelusTab.id, { active: true });
        await browser.windows.update(firstTelusTab.windowId, {
          focused: true,
        });
        await browser.sidePanel.setOptions({
          tabId: firstTelusTab.id,
          path: "telus-sidepanel.html",
          enabled: true,
        });
      } else {
        await browser.tabs.create({ url: PROVIDER_PORTAL_URL });
      }
    } catch (e) {
      console.log("Error in clicking action icon:", e);
    }
  });
});
