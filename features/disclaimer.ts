import { MatchPattern } from "wxt/utils/match-patterns";
import { storageConfig } from "@/shared/storage";
import { defineFeature } from "./define";

const disclaimerUrlPattern = new MatchPattern(
  "https://providerportal.telushealth.com/disclaimer*"
);

/**
 * Accepts the disclaimer if its text was accepted before; otherwise remembers
 * the text when the user accepts it. Waits for the button and its text for as
 * long as the page takes to show them. Returns a function that stops waiting.
 */
function handleDisclaimer() {
  const observer = new MutationObserver(look);
  observer.observe(document.getElementById("root") ?? document.body, {
    childList: true,
    subtree: true,
  });
  look();
  return () => observer.disconnect();

  async function look() {
    const button = document.getElementById(
      "shellrewrite_disclaimer_legaldisclaimer_button_accept"
    );
    const legalText = document.getElementById(
      "shellrewrite_disclaimer_legaldisclaimer_label_pagedescription"
    )?.textContent;
    if (!(button instanceof HTMLButtonElement) || button.disabled) return;
    if (!legalText) return;
    observer.disconnect();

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
  }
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
    let stop: (() => void) | undefined;
    // Looks at the page only while it is the disclaimer.
    const onPage = (url: string) => {
      stop?.();
      stop = disclaimerUrlPattern.includes(url)
        ? handleDisclaimer()
        : undefined;
    };
    onPage(location.href);
    // The outer portal is a single-page app: it moves to and from the
    // disclaimer without loading a new page.
    ctx?.addEventListener(window, "wxt:locationchange", ({ newUrl }) =>
      onPage(newUrl.href)
    );
  },
});
