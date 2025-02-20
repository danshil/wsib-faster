import { defineConfig } from "wxt";

// See https://wxt.dev/api/config.html
export default defineConfig({
  extensionApi: "chrome",
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "WSIB Faster",
    permissions: ["sidePanel", "storage", "tabs"],
    action: {},
  },
});
