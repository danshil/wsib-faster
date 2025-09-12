import React from "react";
import ReactDOM from "react-dom/client";
import OptionsPage from "@/components/OptionsPage.tsx";
import "@/assets/tailwind.css";
import { ThemeProvider } from "@/components/ui/theme-provider";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
      <OptionsPage />
    </ThemeProvider>
  </React.StrictMode>
);
