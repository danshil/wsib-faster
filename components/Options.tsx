import React from "react";
import ReactDOM from "react-dom/client";
import "@/assets/tailwind.css";
import { ErrorBoundary } from "react-error-boundary";
import ErrorFallback from "@/components/ErrorFallback";
import Features from "@/components/Features";
import ThemeProvider from "@/components/ui/theme-provider";
import { ModeToggle } from "@/components/ui/mode-toggle";
import DataManagement from "./DataManagement";
import Medications from "./Medications";
import About from "./About";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <ThemeProvider>
        <div className="bg-muted text-foreground dark:bg-background min-h-dvh">
          {/* Same bar as the side panel, so both read as one product. */}
          <header className="border-b-4 border-(--brand-wsib-green) bg-(--brand-purple) text-white">
            <div className="mx-auto flex max-w-3xl items-center gap-2 px-6 py-3">
              <h1 className="grow text-lg font-medium">WSIB Faster settings</h1>
              <ModeToggle />
            </div>
          </header>
          <main className="mx-auto grid max-w-3xl gap-10 px-6 py-8">
            <Features />
            <Medications />
            <DataManagement />
            <About />
          </main>
        </div>
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
