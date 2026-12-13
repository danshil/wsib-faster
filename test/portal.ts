import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Anonymized copies of the TELUS Health / WSIB eProvider Reporting pages.
 * See test/fixtures/portal/README.md for where they came from.
 */
export const FIXTURE_DIR = join(import.meta.dirname, "fixtures", "portal");

export const pages = {
  disclaimer: "00-disclaimer.html",
  entry: "01-entry.html",
  selectProfile: "02-select-profile.html",
  formSearch: "03-form-search.html",
  formSearchResults: "04-form-search-results.html",
  formSearchResultsCreate: "05-form-search-results-create.html",
  form8WorkerDetails: "form8-1-worker-details.html",
  form8HealthProfessional: "form8-2-health-professional.html",
  form8Clinical: "form8-3-clinical.html",
  form8TreatmentAndRtw: "form8-4-treatment-and-rtw.html",
  form8Instructions: "form8-5-instructions.html",
  fafWorkerDetails: "faf-1-worker-details.html",
  fafHealthProfessional: "faf-2-health-professional.html",
  fafTreatmentAndRtw: "faf-3-treatment-and-rtw.html",
  fafInstructions: "faf-4-instructions.html",
} as const;

export type PageName = keyof typeof pages;

export function readPage(name: PageName): string {
  return readFileSync(join(FIXTURE_DIR, pages[name]), "utf8");
}

/** Page HTML without stylesheet links (the DOM test environment can't load them). */
function readPageForDom(name: PageName): string {
  return readPage(name).replace(/<link\b[^>]*>/gi, "");
}

export function allPageFiles(): string[] {
  return readdirSync(FIXTURE_DIR).filter((f) => f.endsWith(".html"));
}

/** Replace the test document with a saved portal page. */
export function loadPage(name: PageName): Document {
  const parsed = new DOMParser().parseFromString(
    readPageForDom(name),
    "text/html"
  );
  // Inline handlers (onclick="submitForm()") call portal JavaScript that is not
  // part of the capture; strip them so clicks don't throw ReferenceErrors.
  parsed.querySelectorAll("*").forEach((el) => {
    for (const attr of [...el.attributes]) {
      if (attr.name.startsWith("on")) el.removeAttribute(attr.name);
    }
  });
  document.head.innerHTML = parsed.head.innerHTML;
  document.body.innerHTML = parsed.body.innerHTML;
  return document;
}

/** Parse a page without touching the global document (for read-only checks). */
export function parsePage(name: PageName): Document {
  return new DOMParser().parseFromString(readPageForDom(name), "text/html");
}

/** Every page as a parsed Document, for "does this selector exist anywhere?" checks. */
export function parseAllPages(): Record<PageName, Document> {
  return Object.fromEntries(
    (Object.keys(pages) as PageName[]).map((n) => [n, parsePage(n)])
  ) as Record<PageName, Document>;
}
