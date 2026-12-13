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
    permissions: ["sidePanel", "storage", "tabs", "downloads"],
    action: {}, // required line to enable browser.action.onClicked event without defaulting to a popup (or if using activeTab permission),
  }),
  react: {
    vite: {
      babel: {
        plugins: ["babel-plugin-react-compiler"],
      },
    },
  },
  vite: () => ({
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./"),
      },
    },
  }),
});
