import { MatchPattern } from "wxt/utils/match-patterns";
import { storageConfig } from "@/shared/storage";
import { defineFeature } from "./define";

const disclaimerUrlPattern = new MatchPattern(
  "https://providerportal.telushealth.com/disclaimer*"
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

      if ((await storageConfig.legalContent.getValue()) === legalText) {
        button.click();
      } else {
        // New or changed text: the user reads and accepts it once, by hand.
        button.addEventListener(
          "click",
          () => void storageConfig.legalContent.setValue(legalText),
          { once: true }
        );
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
  label: "Accept the disclaimer automatically",
  description: "Only when its text matches one you have accepted before.",
  group: "reach",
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
