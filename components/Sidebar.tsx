"use client";

import React from "react";
import ReactDOM from "react-dom/client";
import "@/assets/tailwind.css";
import SelectionPage from "@/components/SelectionPage";
import { ThemeProvider } from "@/components/ui/theme-provider";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
      <SelectionPage />
    </ThemeProvider>
  </React.StrictMode>
);
