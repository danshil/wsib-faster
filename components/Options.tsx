import ErrorFallback from "@/components/ErrorFallback";
import Features from "@/components/Features";

import React from "react";
import ReactDOM from "react-dom/client";
import "@/assets/tailwind.css";
import { ErrorBoundary } from "react-error-boundary";
import ThemeProvider from "@/components/ui/theme-provider";
import DataManagement from "./DataManagement";
import About from "./About";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <ThemeProvider>
        <div className="p-10 select-none">
          <h1 className="mb-3 scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance">
            Options
          </h1>
          <DataManagement />
          <Features />
          <About />
        </div>
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
