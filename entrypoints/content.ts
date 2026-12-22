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
  // As soon as the page is read. The default can wait up to 0.2 s more for
  // images; by now the portal's own scripts have already run.
  runAt: "document_end",
  async main(ctx) {
    if (import.meta.env.DEV) console.log("💊 WSIB Faster (development)");

    await runFeatures(await storageConfig.settings.getValue(), { ctx });
  },
});
