export default async function getCurrentTab(url: string = "https://*/") {
  let queryOptions = { active: true, lastFocusedWindow: true, url };
  let [tab] = await chrome.tabs.query(queryOptions);
  return tab;
}
