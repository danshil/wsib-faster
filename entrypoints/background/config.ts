import { MatchPattern } from "wxt/utils/match-patterns";

/**
 * The TELUS Health provider portal. The outer page is on providerportal;
 * the WSIB forms load in an iframe from hsmportal. Nothing else on
 * telushealth.com is touched.
 */
export const PORTAL = {
  HOME: "https://providerportal.telushealth.com/",
  MATCHES: [
    "https://providerportal.telushealth.com/*",
    "https://hsmportal.telushealth.com/*",
  ],
  NEW_TABS: ["chrome://newtab/", "about:newtab", "about:blank"],
};

const portalPatterns = PORTAL.MATCHES.map((p) => new MatchPattern(p));

/** Whether `url` is a page of the portal (either host). */
export function isPortalUrl(url: string) {
  return portalPatterns.some((pattern) => pattern.includes(url));
}
