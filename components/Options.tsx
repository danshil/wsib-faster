import ErrorFallback from "@/components/ErrorFallback";
import Features from "@/components/Features";

import React from "react";
import ReactDOM from "react-dom/client";
import "@/assets/tailwind.css";
import { ErrorBoundary } from "react-error-boundary";
import ThemeProvider from "@/components/ui/theme-provider";
import DataManagement from "./DataManagement";
import ReadMe from "./ReadMe";
import { Card } from "./ui/card";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <ThemeProvider>
        <div className="p-10 select-none">
          <h1 className="text-balances text-centre mb-3 scroll-m-20 text-4xl font-extrabold tracking-tight">
            Options
          </h1>
          <DataManagement />
          <Features />
          <Card className="p-6">
            <ReadMe />
          </Card>
        </div>
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
