import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: (configEnv) => ({
    name: "WSIB Faster",
    permissions: ["sidePanel", "storage", "tabs", "downloads"],
    action: {}, // required line to enable browser.action.onClicked event without defaulting to a popup (or if using activeTab permission),
    content_security_policy: {
      extension_pages:
        configEnv.mode === "development"
          ? `script-src 'self' 'wasm-unsafe-eval' http://localhost:3000 http://localhost:8097; object-src 'self'`
          : `script-src 'self' 'wasm-unsafe-eval'; object-src 'self'`,
    },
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
