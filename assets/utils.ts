export function capitalizeFirstLetter(string: string): string | undefined {
  return string?.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
}

export async function getCurrentTab(url: string = "https://*/") {
  const queryOptions = { active: true, lastFocusedWindow: true, url };
  try {
    const [tab] = await browser.tabs.query(queryOptions);
    return tab;
  } catch (e) {
    console.log("Error in getCurrentTab:", e);
    return undefined;
  }
}
