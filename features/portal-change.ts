import { browser } from "wxt/browser";
import { defineFeature } from "./define";
import { showNotice } from "./notice";
import { findPortalChange, type PortalChange } from "@/portal/pages";
import { ISSUES_URL } from "@/shared/links";

/**
 * A new GitHub issue, already written. It is public: never add field values,
 * the Form ID or the page's address.
 */
function reportUrl({ page, missing }: PortalChange) {
  const params = new URLSearchParams({
    title: `The portal changed: ${page}`,
    body: [
      `Page: ${page}`,
      `Missing fields: ${missing.join(", ") || "none"}`,
      `WSIB Faster: ${browser.runtime.getManifest().version}`,
      "",
      "Anything else you noticed (never include patient information):",
      "",
    ].join("\n"),
  });
  return `${ISSUES_URL}/new?${params}`;
}

export default defineFeature({
  id: "portalChange",
  label: "Warn when the portal changes",
  description:
    "Says so above the form when a field WSIB Faster uses is no longer there.",
  group: "page",
  defaultEnabled: true,
  run() {
    const change = findPortalChange();
    if (!change) return;
    const link = Object.assign(document.createElement("a"), {
      href: reportUrl(change),
      textContent: "Report it",
      target: "_blank",
      rel: "noreferrer",
      style: "margin-left: 8px; text-decoration: underline;",
    });
    showNotice("portal", [
      [
        "WSIB seems to have changed this page, so some features may not work here. Check the form before you submit it.",
        link,
      ],
    ]);
  },
});
