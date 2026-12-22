/**
 * Tells an open form to use the provider or location just chosen. Only the
 * form it was chosen for changes: the one the bar is on, or the one in the
 * tab beside the side panel. Store the choice first; the form reads it.
 */
import { browser } from "wxt/browser";

export type ProfileKind = "provider" | "location";
type Listener = (kind: ProfileKind) => unknown;

const listeners = new Set<Listener>();

/** Runs `listener` when a profile is chosen for this page's form. */
export function onUseProfile(listener: Listener) {
  listeners.add(listener);
  browser.runtime.onMessage.addListener((message) => {
    if (message?.type === "useProfile") listener(message.kind);
  });
}

/** From the bar: a profile was chosen on this page. */
export function announceHere(kind: ProfileKind) {
  listeners.forEach((listener) => listener(kind));
}

/** From the side panel: a profile was chosen for the tab beside it. */
export async function announceToTab(kind: ProfileKind) {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return;
  // Rejects when that tab has no portal page: then there is no form to fill.
  await browser.tabs
    .sendMessage(tab.id, { type: "useProfile", kind })
    .catch(() => {});
}
