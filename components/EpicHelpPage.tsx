import React from "react";
import ReactDOM from "react-dom/client";
import "@/assets/tailwind.css";
import { ErrorBoundary } from "react-error-boundary";
import EpicHelp from "./EpicHelp";
import ErrorFallback from "./ErrorFallback";
import { ModeToggle } from "./ui/mode-toggle";
import ThemeProvider from "./ui/theme-provider";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <ThemeProvider>
        <div className="bg-muted text-foreground dark:bg-background min-h-dvh">
          {/* Same bar as the settings page and the side panel. */}
          <header className="border-b-4 border-(--brand-wsib-green) bg-(--brand-purple) text-white">
            <div className="mx-auto flex max-w-3xl items-center gap-2 px-6 py-3">
              <h1 className="grow text-lg font-medium">
                Paste patient details from Epic
              </h1>
              <ModeToggle />
            </div>
          </header>
          {/* A size of its own: Chrome shrinks text on extension pages. */}
          <main className="mx-auto grid max-w-3xl gap-10 px-6 py-8 text-base">
            <EpicHelp />
          </main>
        </div>
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
