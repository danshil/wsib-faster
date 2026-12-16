import "typed-query-selector";
import { defineContentScript } from "wxt/utils/define-content-script";
import { features, isEnabled } from "@/features";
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

    const settings = await storageConfig.settings.getValue();
    for (const feature of features) {
      if (!isEnabled(settings, feature)) continue;
      if (feature.appliesTo && !feature.appliesTo(location)) continue;
      try {
        await feature.run({ ctx });
      } catch (error) {
        // One broken feature (e.g. after a portal change) must not stop the rest.
        console.error(`WSIB Faster: feature "${feature.id}" failed`, error);
      }
    }
  },
});
