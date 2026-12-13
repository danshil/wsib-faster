import { storage } from "wxt/utils/storage";
import { MatchPattern } from "wxt/utils/match-patterns";
import { defineFeature } from "./define";

const disclaimerUrlPattern = new MatchPattern(
  "*://*.telushealth.com/disclaimer*"
);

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

export default defineFeature({
  id: "autoClickDisclaimer",
  label: "Auto-click the disclaimer if you've accepted the same text before",
  defaultEnabled: true,
  appliesTo: (location) =>
    location.hostname === "providerportal.telushealth.com",
  run({ ctx }) {
    if (disclaimerUrlPattern.includes(location.href)) {
      findAndClickDisclaimerButton();
    } else {
      // The outer portal is a single-page app: watch for client-side navigation.
      ctx?.addEventListener(window, "wxt:locationchange", ({ newUrl }) => {
        if (disclaimerUrlPattern.includes(newUrl.href)) {
          findAndClickDisclaimerButton();
        }
      });
    }
  },
});
