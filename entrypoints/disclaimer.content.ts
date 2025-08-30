export default defineContentScript({
  matches: ["https://providerportal.telushealth.com/*"],
  allFrames: true,
  main(ctx) {
    console.log(import.meta.env.DEV && "💊 disclaimer.content.ts loaded");

    ctx.addEventListener(window, "wxt:locationchange", ({ newUrl }) => {
      if (new MatchPattern("*://*.telushealth/disclaimer*").includes(newUrl))
        clickDisclaimerButton();
    });
  },
});

async function clickDisclaimerButton() {
  try {
    const button = document.getElementById(
      "shellrewrite_disclaimer_legaldisclaimer_button_accept"
    );
    if (button instanceof HTMLButtonElement && !button.disabled) {
      const legalText = document.getElementById(
        "shellrewrite_disclaimer_legaldisclaimer_label_pagedescription"
      )?.textContent;
      if (legalText) {
        const legalContent = storage.defineItem<string>("local:legalContent", {
          fallback: "",
        });
        const storedLegalContent = await legalContent.getValue();
        if (storedLegalContent !== legalText) {
          await legalContent.setValue(legalText);
        } else {
          button.click();
        }
      }
    }
  } catch (error) {
    console.log("Error getting legal content:", error);
  }
}
