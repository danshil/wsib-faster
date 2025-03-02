export default async function getCurrentTab(url: string = "https://*/") {
  const queryOptions = { active: true, lastFocusedWindow: true, url };
  try {
    const [tab] = await browser.tabs.query(queryOptions);
    return tab;
  } catch (e) {
    console.log("Error in getCurrentTab:", e);
    return undefined;
  }
}
