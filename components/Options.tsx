"use client";

import React from "react";
import ReactDOM from "react-dom/client";
import "@/assets/tailwind.css";
import { ThemeProvider } from "@/components/ui/theme-provider";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
      <DataManagement />
    </ThemeProvider>
  </React.StrictMode>
);
