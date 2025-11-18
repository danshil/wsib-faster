"use client";

import React from "react";
import ReactDOM from "react-dom/client";
import "@/assets/tailwind.css";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { ErrorBoundary } from "react-error-boundary";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <ThemeProvider>
        <SelectionPage />
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
