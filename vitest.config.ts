import { defineConfig } from "vitest/config";
import { WxtVitest } from "wxt/testing/vitest-plugin";

export default defineConfig({
  plugins: [WxtVitest()],
  test: {
    // Content-script tests load saved (anonymized) portal pages into a DOM.
    environment: "happy-dom",
  },
});
