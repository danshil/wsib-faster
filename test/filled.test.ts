/** What WSIB Faster marks as filled, and undoing it (features/filled.ts). */
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import defaultValues from "@/features/default-values";
import discussedRtw from "@/features/discussed-rtw";
import { FILLED_CLASS } from "@/features/filled";
import providerLocation from "@/features/provider-location";
import { announceHere } from "@/shared/profile-choice";
import { emptyLocation, emptyProvider } from "@/shared/profiles";
import type { Location, Provider } from "@/shared/schemas";
import { storageConfig } from "@/shared/storage";
import { addPortalProvinceScript, loadPage } from "./portal";

// Fictional profiles.
const A: Provider = {
  ...emptyProvider,
  profileName: "A",
  providerName: "Dr A",
  designation: "Physician",
  invoiceNum: "111",
  hstNumber: "123456789RT0001",
  isDefault: true,
};
const B: Provider = {
  ...A,
  profileName: "B",
  invoiceNum: "222",
  hstNumber: "",
  isDefault: false,
};
const Main: Location = {
  ...emptyLocation,
  profileName: "Main",
  streetAddress: "1 Test Rd",
  city: "Ottawa",
  postalCode: "K1A 0B1",
  phoneNumber: "613-555-0100",
  faxNumber: "613-555-0101",
  isDefault: true,
};

type Field = HTMLInputElement | HTMLSelectElement;
const field = (name: string) =>
  document.querySelector<Field>(`[name="dataElements(${name})"]`)!;
const marked = () =>
  [...document.querySelectorAll<Field>(`.${FILLED_CLASS}`)].map((box) =>
    box.name.replace(/^dataElements\((.*)\)$/, "$1")
  );
const bar = () => document.getElementById("wsib-faster-filled");
const press = () => bar()!.querySelector("button")!.click();
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

/** Edits a box as the user would. */
function edit(name: string, value: string) {
  field(name).value = value;
  field(name).dispatchEvent(new Event("input", { bubbles: true }));
  field(name).dispatchEvent(new Event("change", { bubbles: true }));
}

const address = [
  "provStreet",
  "provCity",
  "provCountryCode",
  "provProvince",
  "provPostalCode",
];
const valuesOf = (names: string[]) => names.map((name) => field(name).value);

beforeEach(async () => {
  fakeBrowser.reset();
  await storageConfig.savedProviders.setValue([A, B]);
  await storageConfig.savedLocations.setValue([Main]);
});

/** Opens Form 8's Health Professional page, with the portal's own address. */
async function openPage2() {
  loadPage("form8HealthProfessional");
  addPortalProvinceScript();
  edit("provCountryCode", "USA");
  edit("provProvince", "NY");
  edit("provStreet", "9 Old St");
  const before = valuesOf(address);
  await providerLocation.run({});
  return before;
}

describe("boxes WSIB Faster filled", () => {
  it("marks and counts them", async () => {
    await openPage2();
    expect(marked()).toEqual(
      expect.arrayContaining([
        "invoiceNum",
        "HSTRegistrationNumber",
        "provStreet",
      ])
    );
    expect(marked()).not.toContain("serviceDate");
    expect(bar()!.textContent).toContain(`filled ${marked().length} boxes`);
  });

  it("does not mark a box that already held the value", async () => {
    loadPage("form8HealthProfessional");
    addPortalProvinceScript();
    edit("provCity", "Ottawa");
    await providerLocation.run({});
    expect(marked()).not.toContain("provCity");
  });

  it("undoes all of it, country and province included, and fills again", async () => {
    const before = await openPage2();
    const filled = valuesOf(address);
    expect(filled).toEqual(["1 Test Rd", "Ottawa", "CAN", "ON", "K1A 0B1"]);

    press();
    expect(valuesOf(address)).toEqual(before);
    expect(valuesOf(["invoiceNum", "HSTRegistrationNumber"])).toEqual(["", ""]);
    expect(marked()).toEqual([]);

    expect(bar()!.querySelector("button")!.textContent).toBe("Fill again");
    press();
    expect(valuesOf(address)).toEqual(filled);
    expect(field("invoiceNum").value).toBe("111");
  });

  it("leaves an edited box alone", async () => {
    await openPage2();
    const count = marked().length;
    edit("invoiceNum", "777");
    expect(marked()).toHaveLength(count - 1);
    press();
    expect(field("invoiceNum").value).toBe("777");
    expect(field("HSTRegistrationNumber").value).toBe("");
  });

  it("does not fill over what was typed after undoing", async () => {
    await openPage2();
    press();
    edit("invoiceNum", "777");
    press();
    expect(field("invoiceNum").value).toBe("777");
    expect(field("HSTRegistrationNumber").value).toBe(A.hstNumber);
  });

  it("never mixes two addresses: editing one part keeps it all", async () => {
    await openPage2();
    edit("provStreet", "1 Test Rd, Suite 2");
    expect(marked()).not.toContain("provCity");
    press();
    expect(valuesOf(address)).toEqual([
      "1 Test Rd, Suite 2",
      "Ottawa",
      "CAN",
      "ON",
      "K1A 0B1",
    ]);
  });

  it("after a switch, still goes back to before WSIB Faster", async () => {
    await openPage2();
    await storageConfig.lastProviderName.setValue("B");
    announceHere("provider");
    await settle();
    expect(field("invoiceNum").value).toBe("222");
    // B has no HST number: the box is blank again, as it was at first.
    expect(marked()).not.toContain("HSTRegistrationNumber");
    press();
    expect(field("invoiceNum").value).toBe("");
  });

  it("covers the defaults and the return-to-work answer", async () => {
    loadPage("fafWorkerDetails");
    addPortalProvinceScript();
    await defaultValues.run({});
    await discussedRtw.run({});
    const yes = document.querySelector<HTMLInputElement>(
      '[name="dataElements(rtwDiscussion)"][value="Y"]'
    )!;
    expect(yes.checked).toBe(true);
    expect(marked()).toEqual(
      expect.arrayContaining(["workerCountryCode", "rtwDiscussion"])
    );

    press();
    expect(yes.checked).toBe(false);
    expect(field("workerCountryCode").value).toBe("");
    press();
    expect(yes.checked).toBe(true);
  });

  it("drops the mark when the user answers No", async () => {
    loadPage("form8TreatmentAndRtw");
    await discussedRtw.run({});
    expect(marked()).toEqual(["rtwDiscuss"]);
    document
      .querySelector<HTMLInputElement>('[value="rtwDiscuss_no"]')!
      .click();
    expect(marked()).toEqual([]);
    expect(bar()).toBeNull();
  });

  it("shows one bar on the search page, in its own form", async () => {
    loadPage("formSearch");
    await defaultValues.run({});
    expect(bar()!.textContent).toMatch(/filled \d box/);
    expect(bar()!.closest("form")!.getAttribute("name")).toBe(
      "formsSearchForm"
    );
  });
});
