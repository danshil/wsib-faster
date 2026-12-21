import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  // Every import is written out, so files read the same to people, editors and tools.
  imports: false,
  manifest: () => ({
    name: "WSIB Faster",
    permissions: ["sidePanel", "storage", "tabs"],
    host_permissions: ["https://places.googleapis.com/*"],
    action: {}, // required line to enable browser.action.onClicked event without defaulting to a popup (or if using activeTab permission),
  }),
  vite: () => ({
    plugins: [tailwindcss()],
    build: {
      // Vite's 500 kB default is meant for websites, where size means
      // download time. An extension loads from disk, and the large "vendor"
      // chunk (React, Zod, Radix…) loads only with the side panel and the
      // settings page, never on portal pages. Still warn if it grows a lot.
      chunkSizeWarningLimit: 700,
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./"),
      },
    },
  }),
  hooks: {
    "vite:build:extendConfig": (entrypoints, config) => {
      // Only the side panel and settings page share chunks. The content
      // script and background are single files that cannot be split.
      if (!entrypoints.some((e) => e.type === "options")) return;
      config.build ??= {};
      config.build.rolldownOptions ??= {};
      config.build.rolldownOptions.output = {
        ...config.build.rolldownOptions.output,
        // Name shared chunks by what they hold. Left alone, the bundler
        // names each after one module in it (e.g. "LocationFields").
        codeSplitting: {
          groups: [
            // WXT's browser and storage helpers. The background shares
            // these with the pages, so keep them small and apart: otherwise
            // the background would load React with the vendor chunk.
            {
              name: "browser-api",
              test: /node_modules[\\/](wxt|@wxt-dev|@webext-core)[\\/]/,
              priority: 3,
            },
            // Our own code the background shares with the pages. Without
            // this it lands in "shared-ui", which loads React, and the
            // background crashes on start. Add any other module of ours
            // that entrypoints/background/ imports
            // (test/background-build.test.ts fails if one is missing).
            {
              name: "shared-data",
              test: /[\\/]shared[\\/](storage|address|types)\.ts$/,
              priority: 3,
            },
            { name: "vendor", test: /node_modules/, priority: 2 },
            // App code both pages use: components, schemas, storage.
            { name: "shared-ui", minShareCount: 2, priority: 1 },
          ],
        },
      };
    },
  },
});
