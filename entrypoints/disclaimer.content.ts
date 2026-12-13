import { storageConfig } from "@/assets/config";

export default defineContentScript({
  matches: ["https://providerportal.telushealth.com/*"],
  allFrames: true,
  async main(ctx) {
    const settings = await storageConfig.settings.getValue();

    if (settings.autoClickDisclaimer) {
      console.log(import.meta.env.DEV && "💊 disclaimer.content.ts loaded");

      const disclaimerUrlPattern = new MatchPattern(
        "*://*.telushealth.com/disclaimer*"
      );

      if (disclaimerUrlPattern.includes(location.href)) {
        findAndClickDisclaimerButton();
      } else {
        ctx.addEventListener(window, "wxt:locationchange", ({ newUrl }) => {
          if (disclaimerUrlPattern.includes(newUrl.href)) {
            findAndClickDisclaimerButton();
          }
        });
      }
    }
  },
});

/**
 * Finds and clicks the disclaimer button. It tries to find the button immediately,
 * and if not found, sets up a MutationObserver to wait for it to appear.
 */
export async function findAndClickDisclaimerButton() {
  const rootElement = document.getElementById("root") || document.body;
  if (!rootElement) return;

  let observer: MutationObserver | null = null;

  const cleanup = () => {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  };

  const attemptToClick = async () => {
    const button = document.getElementById(
      "shellrewrite_disclaimer_legaldisclaimer_button_accept"
    );

    if (!(button instanceof HTMLButtonElement) || button.disabled) {
      return false;
    }

    cleanup();

    try {
      const legalText = document.getElementById(
        "shellrewrite_disclaimer_legaldisclaimer_label_pagedescription"
      )?.textContent;

      if (!legalText) return true;

      const legalContent = storage.defineItem<string>("local:legalContent", {
        fallback: "",
      });
      const storedLegalContent = await legalContent.getValue();

      if (storedLegalContent === legalText) {
        button.click();
      } else {
        await legalContent.setValue(legalText);
      }
    } catch (error) {
      console.error("Error processing legal content:", error);
    }
    return true;
  };

  if (await attemptToClick()) return;

  observer = new MutationObserver(attemptToClick);

  observer.observe(rootElement, {
    childList: true,
    subtree: true,
  });

  setTimeout(cleanup, 1000);
}
