import ErrorFallback from "@/components/ErrorFallback";

import React from "react";
import ReactDOM from "react-dom/client";
import "@/assets/tailwind.css";
import "@/shared/zod-messages";
import { ErrorBoundary } from "react-error-boundary";
import ThemeProvider from "@/components/ui/theme-provider";
import SelectionPage from "./SelectionPage";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <ThemeProvider>
        <SelectionPage />
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
