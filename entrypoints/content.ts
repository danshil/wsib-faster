import "typed-query-selector";
import { defineContentScript } from "wxt/utils/define-content-script";
import { runFeatures } from "@/features";
import { storageConfig } from "@/shared/storage";
import { PORTAL } from "@/entrypoints/background/config";

/**
 * The only content script. Runs in every frame of the TELUS Health portal's
 * two hosts, including the eProvider Reporting iframe, and runs each enabled
 * feature.
 */
export default defineContentScript({
  matches: PORTAL.MATCHES,
  allFrames: true,
  async main(ctx) {
    if (import.meta.env.DEV) console.log("💊 WSIB Faster (development)");

    await runFeatures(await storageConfig.settings.getValue(), { ctx });
  },
});
