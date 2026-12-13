import { defineFeature } from "./define";

/**
 * Fixes the back button URL to point to the provider portal.
 */
export function fixBackButton() {
  const backButton = document.querySelector(
    'input[value="BACK"][type="button"]'
  );
  const backButtonParent =
    backButton?.parentElement as HTMLAnchorElement | null;
  if (
    backButton &&
    backButtonParent?.href === "https://auth.telushealth.com/wsib_page"
  ) {
    backButtonParent.href = "https://providerportal.telushealth.com/";
  }
}

export default defineFeature({
  id: "fixBackButton",
  label:
    "Fix the 'Back' button behaviour on the 'What would you like to do?' eProvider Reporting page",
  defaultEnabled: true,
  run: fixBackButton,
});
