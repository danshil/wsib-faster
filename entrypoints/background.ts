const PROVIDER_PORTAL_URL = "https://providerportal.telushealth.com/";
const TELUS_ORIGIN_MATCH_PATTERN = new MatchPattern(
  "https://*.telushealth.com/*",
);

export default defineBackground(() => {
  browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

  browser.tabs.onUpdated.addListener(async (tabId, info, tab) => {
    if (!tab.url) return;

    if (TELUS_ORIGIN_MATCH_PATTERN.includes(tab.url)) {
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
    if (!tab || !tab.url || !tab.id) {
      await browser.tabs.create({ url: PROVIDER_PORTAL_URL });
      return;
    }

    if (!TELUS_ORIGIN_MATCH_PATTERN.includes(tab.url)) {
      const existingTabs = await browser.tabs.query({});
      const telusTab = existingTabs.find(
        (t) => t.url && TELUS_ORIGIN_MATCH_PATTERN.includes(t.url),
      );

      if (telusTab && telusTab.id) {
        await browser.tabs.update(telusTab.id, { active: true });
      } else {
        await browser.tabs.create({ url: PROVIDER_PORTAL_URL });
      }
    } else {
      await browser.sidePanel.open({ tabId: tab.id });
    }
  });
});
