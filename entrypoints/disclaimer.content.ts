export default defineContentScript({
  matches: ["https://providerportal.telushealth.com/*"],
  allFrames: true,
  main(ctx) {
    const root = document.getElementById("root");
    if (!root) return;

    const timeoutID = ctx.setTimeout(() => observer.disconnect(), 500);

    const observer = new MutationObserver(async () => {
      try {
        const button = document.getElementById(
          "shellrewrite_disclaimer_legaldisclaimer_button_accept"
        );
        if (button instanceof HTMLButtonElement && !button.disabled) {
          observer.disconnect();
          clearTimeout(timeoutID);

          const legalText = document.getElementById(
            "shellrewrite_disclaimer_legaldisclaimer_label_pagedescription"
          )?.textContent;

          if (legalText) {
            const legalContent = storage.defineItem<string>(
              "local:legalContent",
              {
                fallback: "",
              }
            );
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
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
    });
  },
});
