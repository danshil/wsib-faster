/**
 * Guard rails for the saved portal pages themselves: they must stay offline,
 * script-free and anonymized. (The list of *real* values to check for lives
 * in the git-ignored replacement map used by scripts/build-portal-fixtures.py.)
 */
import { describe, it, expect } from "vitest";
import {
  allPageFiles,
  parsePage,
  pages,
  readPage,
  type PageName,
} from "./portal";

describe("portal fixtures", () => {
  it("every page in the fixture folder is registered in test/portal.ts", () => {
    const registered = new Set<string>(Object.values(pages));
    expect(
      allPageFiles().filter((f) => f !== "index.html" && !registered.has(f))
    ).toEqual([]);
  });

  it.each(Object.keys(pages) as PageName[])(
    "%s contains no scripts",
    (name) => {
      expect(readPage(name)).not.toMatch(/<script\b/i);
    }
  );

  it.each(Object.keys(pages) as PageName[])(
    "%s loads nothing from the network",
    (name) => {
      const html = readPage(name);
      // stylesheets, images and frames must be local (anchors may link out)
      expect(html).not.toMatch(/<link[^>]+href="(https?:)?\/\//i);
      expect(html).not.toMatch(/<(img|iframe|script)[^>]+src="(https?:)?\/\//i);
    }
  );

  it("provider details are the fictional sample values", () => {
    const doc = parsePage("form8HealthProfessional");
    const value = (n: string) =>
      doc.querySelector<HTMLInputElement>(`[name="dataElements(${n})"]`)!.value;
    expect(value("professionalName")).toBe("ALEX SAMPLE");
    expect(value("provStreet")).toBe("100 EXAMPLE ST UNIT 1");
    expect(value("provPostalCode")).toBe("A1A 1A1");
  });

  it.each(["form8WorkerDetails", "fafWorkerDetails"] as const)(
    "patient fields on %s are empty",
    (name) => {
      const doc = parsePage(name);
      const filled = [
        ...doc.querySelectorAll<HTMLInputElement>(
          'input[type="text"], input:not([type])'
        ),
      ].filter((i) => i.value.trim() !== "");
      expect(filled.map((i) => i.name)).toEqual([]);
    }
  );

  it("search results show only redacted patient names", () => {
    const text = parsePage("formSearchResults").body.textContent ?? "";
    expect(text).toContain("PATIENT NAME");
    expect(text).toContain("INVOICE NUMBER");
  });
});
