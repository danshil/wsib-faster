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

/**
 * Disables every form field, as the portal does when it shows a form for
 * review (e.g. a submitted form) instead of for editing.
 */
export function makeReadOnly(root: ParentNode = document) {
  root
    .querySelectorAll<HTMLInputElement>('[name^="dataElements("]')
    .forEach((field) => (field.disabled = true));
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

/** The portal's own country and province/state lists (public reference data). */
export const regions = JSON.parse(
  readFileSync(join(FIXTURE_DIR, "regions.json"), "utf8")
) as {
  countries: [code: string, name: string][];
  provinces: Record<string, [code: string, name: string][]>;
};

/** Country select → the province select it controls. */
const provinceSelectFor: Record<string, string> = {
  countryCode: "province",
  workerCountryCode: "workerProvince",
  employerCountryCode: "employerProvince",
  provCountryCode: "provProvince",
  providerCountryCode: "providerProvince",
};

/**
 * Stand-in for the portal's `triggerProvinceChange` (inline script, run by
 * each country select's `onchange`). The captured pages have no scripts, so
 * tests add this to behave like the live page: changing the country empties
 * the province list and refills it with that country's provinces/states.
 */
export function addPortalProvinceScript() {
  for (const [country, province] of Object.entries(provinceSelectFor)) {
    const countrySelect = document.querySelector<HTMLSelectElement>(
      `select[name="dataElements(${country})"]`
    );
    const provinceSelect = document.querySelector<HTMLSelectElement>(
      `select[name="dataElements(${province})"]`
    );
    if (!countrySelect || !provinceSelect) continue;

    countrySelect.addEventListener("change", () => {
      const option = (value: string, text: string) =>
        Object.assign(document.createElement("option"), {
          value,
          textContent: text,
        });
      provinceSelect.replaceChildren(
        option("", "   --- Select a Province/State ---   "),
        ...(regions.provinces[countrySelect.value] ?? []).map(([code, name]) =>
          option(code, name)
        )
      );
    });
  }
}
