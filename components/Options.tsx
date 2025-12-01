"use client";

import React from "react";
import ReactDOM from "react-dom/client";
import "@/assets/tailwind.css";
import { ErrorBoundary } from "react-error-boundary";
import ThemeProvider from "@/components/ui/theme-provider";
import DataManagement from "./DataManagement";
import ReadMe from "./ReadMe";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <ThemeProvider>
        <div className="m-10 flex max-h-screen gap-10">
          <div className="max-w-1/3 min-w-[500px]">
            <DataManagement />
          </div>
          <div>
            <ReadMe />
          </div>
        </div>
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
