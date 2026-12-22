/** The warning that the portal changed (features/portal-change.ts). */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { runFeatures } from "@/features";
import portalChange from "@/features/portal-change";
import providerLocation from "@/features/provider-location";
import { emptyProvider } from "@/shared/profiles";
import { storageConfig } from "@/shared/storage";
import { loadPage, makeReadOnly, pages, type PageName } from "./portal";

const notice = () => document.getElementById("wsib-faster-notice");
const report = () => {
  const link = notice()?.querySelector("a");
  return link ? new URL(link.href) : undefined;
};
const body = () => report()?.searchParams.get("body") ?? "";
const remove = (name: string) =>
  document
    .querySelectorAll(`[name="dataElements(${name})"]`)
    .forEach((field) => field.remove());
const retitle = (from: string, to: string) =>
  (document.title = document.title.replace(from, to));

beforeEach(() => {
  fakeBrowser.reset();
  vi.spyOn(fakeBrowser.runtime, "getManifest").mockReturnValue({
    manifest_version: 3,
    name: "WSIB Faster",
    version: "1.2.3",
  });
});

describe("when the portal has not changed", () => {
  it.each(Object.keys(pages) as PageName[])(
    "says nothing on %s",
    async (page) => {
      loadPage(page);
      await portalChange.run({});
      expect(notice()).toBeNull();
    }
  );

  it("says nothing on a form shown for review", async () => {
    loadPage("form8Clinical");
    makeReadOnly();
    await portalChange.run({});
    expect(notice()).toBeNull();
  });

  it("says nothing on an unknown page, or an older form", async () => {
    loadPage("form8Clinical");
    remove("diagnosis");
    retitle("CLINICAL", "SUBMIT CONFIRMATION");
    await portalChange.run({});
    expect(notice()).toBeNull();

    loadPage("form8Clinical");
    remove("diagnosis");
    retitle("V3", "V2");
    await portalChange.run({});
    expect(notice()).toBeNull();
  });
});

describe("when the portal has changed", () => {
  it.each([
    ["form8WorkerDetails", "dateOfBirth"],
    ["form8HealthProfessional", "invoiceNum"],
    ["form8Clinical", "diagnosis"],
    ["form8TreatmentAndRtw", "abilityWalkUnableTo"],
    ["form8TreatmentAndRtw", "providerSignature"],
    ["fafWorkerDetails", "rtwDiscussion"],
    ["fafHealthProfessional", "providerStreet"],
    ["fafTreatmentAndRtw", "assessmentDate"],
  ] as const)("%s: warns that %s is missing", async (page, name) => {
    loadPage(page);
    remove(name);
    await portalChange.run({});
    expect(notice()!.textContent).toContain("WSIB seems to have changed");
    expect(body()).toContain(name);
    expect(body()).toContain("1.2.3");
  });

  it("warns on the search page", async () => {
    loadPage("formSearch");
    document.querySelector('[name="claimNumber"]')!.remove();
    await portalChange.run({});
    expect(body()).toContain("claimNumber");
  });

  it("warns about a newer version of a form", async () => {
    loadPage("form8Clinical");
    retitle("V3", "V4");
    await portalChange.run({});
    expect(body()).toContain("Form8 V4 CLINICAL");
  });

  it("warns even when every field was renamed", async () => {
    loadPage("form8Clinical");
    document
      .querySelectorAll('[name^="dataElements("]')
      .forEach((field) => field.setAttribute("name", "renamed"));
    await runFeatures({});
    expect(notice()!.textContent).toContain("WSIB seems to have changed");
  });

  it("reports nothing from the form", async () => {
    loadPage("form8Clinical");
    remove("diagnosis");
    document.querySelector<HTMLTextAreaElement>(
      '[name="dataElements(understandingDesc)"]'
    )!.value = "PRIVATE";
    await portalChange.run({});
    expect(report()!.origin + report()!.pathname).toBe(
      "https://github.com/danshil/wsib-faster/issues/new"
    );
    expect(notice()!.querySelector("a")!.rel).toBe("noreferrer");
    const sent = decodeURIComponent(report()!.search);
    expect(sent).not.toContain("PRIVATE");
    expect(sent).not.toContain("1000080"); // the Form ID
    expect(sent).not.toContain("telushealth");
  });

  it("leaves unexpected text in the title out of the report", async () => {
    loadPage("form8Clinical");
    document.title = "Form8 V4 JANE SAMPLE";
    await portalChange.run({});
    expect(body()).toContain("Form8 V4");
    expect(decodeURIComponent(report()!.search)).not.toContain("JANE");
  });

  it("shares the notice with the provider warnings", async () => {
    await storageConfig.savedProviders.setValue([
      { ...emptyProvider, profileName: "A", providerName: "Dr A" },
    ]);
    loadPage("form8TreatmentAndRtw");
    remove("workerSigned");
    await portalChange.run({});
    await providerLocation.run({});
    expect(notice()!.textContent).toContain("WSIB seems to have changed");
    expect(notice()!.textContent).toContain("provider is not known");
  });
});
