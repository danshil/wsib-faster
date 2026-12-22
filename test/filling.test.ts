/**
 * When provider and location details are filled in, and what is left alone
 * (features/provider-location.ts and the bar in features/profile-picker.ts).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import profilePicker from "@/features/profile-picker";
import providerLocation from "@/features/provider-location";
import { emptyLocation, emptyProvider } from "@/shared/profiles";
import type { Location, Provider } from "@/shared/schemas";
import { storageConfig } from "@/shared/storage";
import { addPortalProvinceScript, loadPage, type PageName } from "./portal";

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
  ...emptyProvider,
  profileName: "B",
  providerName: "Dr B",
  designation: "Nurse",
  invoiceNum: "222",
};
const Other: Provider = {
  ...B,
  profileName: "Other",
  designation: "Other",
  otherDesignation: "Dentist",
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
const Branch: Location = {
  ...Main,
  profileName: "Branch",
  streetAddress: "2 Branch Ave",
  phoneNumber: "613-555-0200",
  faxNumber: "",
  isDefault: false,
};

const { savedProviders, savedLocations, lastProviderName, lastLocationName } =
  storageConfig;

const field = (name: string) =>
  document.querySelector<HTMLInputElement | HTMLSelectElement>(
    `[name="dataElements(${name})"]`
  )!;
const value = (name: string) => field(name).value;

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

/** Opens a page as the portal sends it, holding `values`. */
async function open(
  page: PageName,
  values: Record<string, string> = {},
  formId?: string
) {
  loadPage(page);
  if (formId)
    document.body.innerHTML = document.body.innerHTML.replace(
      "1000080",
      formId
    );
  addPortalProvinceScript();
  for (const [name, v] of Object.entries(values)) field(name).value = v;
  await providerLocation.run({});
  await profilePicker.run({});
  await settle();
}

const menus = () => {
  const [provider, location] = document.querySelectorAll<HTMLSelectElement>(
    "#wsib-faster-profile-picker select"
  );
  return { provider: provider!, location: location! };
};

/** Chooses in the bar above the form. */
async function chooseOnPage(kind: "provider" | "location", name: string) {
  menus()[kind].value = name;
  menus()[kind].dispatchEvent(new Event("change"));
  await settle();
}

/** Chooses in the side panel beside this form. */
async function chooseInSidePanel(kind: "provider" | "location", name: string) {
  await (kind === "provider" ? lastProviderName : lastLocationName).setValue(
    name
  );
  await fakeBrowser.runtime.onMessage.trigger(
    { type: "useProfile", kind },
    {},
    () => {}
  );
  await settle();
}

beforeEach(async () => {
  fakeBrowser.reset();
  await savedProviders.setValue([A, B, Other]);
  await savedLocations.setValue([Main, Branch]);
});

describe("opening a page", () => {
  it.each([
    ["form8HealthProfessional", "invoiceNum"],
    ["form8HealthProfessional", "HSTRegistrationNumber"],
    ["form8HealthProfessional", "provPhoneNumber"],
    ["form8HealthProfessional", "provFaxNumber"],
    ["fafHealthProfessional", "invoiceNum"],
    ["fafHealthProfessional", "providerPhone"],
    ["fafHealthProfessional", "providerFax"],
  ] as const)(
    "%s: leaves everything alone when %s was filled before",
    async (page, name) => {
      const street =
        page === "form8HealthProfessional" ? "provStreet" : "providerStreet";
      await open(page, { [name]: "999", [street]: "9 Typed St" });
      expect(value(name)).toBe("999");
      expect(value(street)).toBe("9 Typed St");
      if (name !== "invoiceNum") expect(value("invoiceNum")).toBe("");
    }
  );
});

describe.each([
  ["in the bar", chooseOnPage],
  ["in the side panel", chooseInSidePanel],
])("choosing a profile %s", (_, choose) => {
  it("leaves nothing of the previous provider", async () => {
    await open("form8HealthProfessional");
    expect(value("HSTRegistrationNumber")).toBe("123456789RT0001");
    await choose("provider", "B");
    expect(value("invoiceNum")).toBe("222");
    expect(value("HSTRegistrationNumber")).toBe("");
  });

  it("leaves nothing of the previous location", async () => {
    await open("form8HealthProfessional");
    await choose("location", "Branch");
    expect(value("provStreet")).toBe("2 Branch Ave");
    expect(value("provPhoneNumber")).toBe("613-555-0200");
    expect(value("provFaxNumber")).toBe("");
  });

  it("keeps a typed invoice number", async () => {
    await open("form8HealthProfessional");
    field("invoiceNum").value = "999";
    await choose("location", "Branch");
    expect(value("invoiceNum")).toBe("999");
    await choose("provider", "B");
    expect(value("invoiceNum")).toBe("999");
    expect(value("HSTRegistrationNumber")).toBe("");
  });

  it("switches a form that was filled on an earlier visit", async () => {
    await open("form8HealthProfessional", {
      invoiceNum: "111",
      HSTRegistrationNumber: "123456789RT0001",
      provStreet: "1 Test Rd",
      provFaxNumber: "613-555-0101",
    });
    await choose("provider", "B");
    await choose("location", "Branch");
    expect(value("invoiceNum")).toBe("222");
    expect(value("HSTRegistrationNumber")).toBe("");
    expect(value("provStreet")).toBe("2 Branch Ave");
    expect(value("provFaxNumber")).toBe("");
  });

  it("changes the whole address, so two are never mixed", async () => {
    await open("form8HealthProfessional", {
      invoiceNum: "999",
      provStreet: "9 Typed St",
      provCity: "Typedville",
    });
    await choose("location", "Branch");
    expect(value("provStreet")).toBe("2 Branch Ave");
    expect(value("provCity")).toBe("Ottawa");
  });

  it("FAF: moves between a listed designation and Other", async () => {
    await open("fafHealthProfessional");
    await choose("provider", "Other");
    expect(field("designation").value).toBe("");
    expect((field("designation") as HTMLSelectElement).selectedIndex).toBe(0);
    expect(value("designationOther")).toBe("Dentist");
    await choose("provider", "B");
    expect(value("designation")).toBe("designation_Nurse");
    expect(value("designationOther")).toBe("");
  });
});

describe("an open form stays as it is", () => {
  beforeEach(async () => {
    await lastProviderName.setValue("B");
    await open("form8HealthProfessional");
    expect(value("invoiceNum")).toBe("222");
  });

  it("when nothing is chosen any more", async () => {
    await lastProviderName.removeValue();
    await settle();
    expect(value("invoiceNum")).toBe("222");
  });

  it("when its profile is deleted", async () => {
    await savedProviders.setValue([A]);
    await settle();
    expect(value("invoiceNum")).toBe("222");
    expect(value("HSTRegistrationNumber")).toBe("");
  });

  it("when another profile is saved", async () => {
    field("provCity").value = "Typedville";
    await savedLocations.setValue([Main, { ...Branch, city: "Hull" }]);
    await settle();
    expect(value("provCity")).toBe("Typedville");
  });

  it("when a profile is chosen for a form in another tab", async () => {
    await lastProviderName.setValue("A");
    await settle();
    expect(value("invoiceNum")).toBe("222");
    // The bar says what is on this form.
    expect(menus().provider.value).toBe("B");
  });
});

describe("changing the profile in use in the side panel", () => {
  it("updates what WSIB Faster filled and keeps what was typed", async () => {
    await open("form8HealthProfessional");
    field("invoiceNum").value = "999";
    await savedProviders.setValue([
      { ...A, invoiceNum: "112", hstNumber: "987654321RT0001" },
      B,
    ]);
    await chooseInSidePanel("provider", "A");
    expect(value("HSTRegistrationNumber")).toBe("987654321RT0001");
    expect(value("invoiceNum")).toBe("999");
  });
});

describe("the bar's menus", () => {
  it("show the profiles that were filled in", async () => {
    await open("form8HealthProfessional");
    expect(menus().provider.value).toBe("A");
    expect(menus().location.value).toBe("Main");
  });

  it("show the provider found on a form filled earlier, not the default", async () => {
    // As after a browser restart, which forgets the choice.
    await open("form8HealthProfessional", { invoiceNum: "222" });
    expect(menus().provider.value).toBe("B");
  });

  it("claim nothing when the form matches no profile", async () => {
    await open("form8HealthProfessional", { invoiceNum: "999" });
    expect(menus().provider.value).toBe("");
    // So that every profile, the default included, can be chosen.
    await chooseOnPage("provider", "A");
    expect(value("HSTRegistrationNumber")).toBe("123456789RT0001");
    expect(value("invoiceNum")).toBe("999");
  });

  it("follow a choice made in the side panel", async () => {
    await open("form8HealthProfessional");
    await chooseInSidePanel("location", "Branch");
    expect(menus().location.value).toBe("Branch");
  });

  it("follow a rename", async () => {
    await open("form8HealthProfessional");
    await savedProviders.setValue([{ ...A, profileName: "A2" }, B]);
    await settle();
    expect(menus().provider.value).toBe("A2");
  });
});

describe("the FAF's Other line", () => {
  it.each([
    ["the designation is Other and has a label", Other, "Dentist"],
    ["not when Other has no label", { ...Other, otherDesignation: "" }, ""],
    [
      "not for a listed designation with a leftover label",
      { ...B, otherDesignation: "Dentist" },
      "",
    ],
  ])("is filled when %s", async (_, provider, line) => {
    await savedProviders.setValue([{ ...provider, isDefault: true }]);
    await open("fafHealthProfessional");
    expect(value("providerSignature")).toBe("Dr B");
    expect(value("designationOther")).toBe(line);
  });
});

describe("Form 8: one provider on pages 2 and 4", () => {
  const PAGE_2 = "form8HealthProfessional";
  const PAGE_4 = "form8TreatmentAndRtw";
  const notice = () =>
    document.getElementById("wsib-faster-notice")?.textContent ?? "";

  /** What the portal shows again when page 4 is opened a second time. */
  const signedByA = {
    providerSignature: "Dr A",
    standardDesignation: "standardDesignation_Physician",
  };

  async function typeSignature(name: string) {
    field("providerSignature").value = name;
    field("providerSignature").dispatchEvent(
      new Event("change", { bubbles: true })
    );
    await settle();
  }

  it("fills page 4 from the provider chosen on page 2", async () => {
    await open(PAGE_2);
    await chooseOnPage("provider", "B");
    await open(PAGE_4);
    expect(value("providerSignature")).toBe("Dr B");
    expect(value("standardDesignation")).toBe("standardDesignation_Nurse");
    expect(notice()).toBe("");
  });

  it("fills only the blank fields on page 4", async () => {
    await open(PAGE_2);
    await open(PAGE_4, {
      standardDesignation: "standardDesignation_Physiotherapist",
    });
    expect(value("standardDesignation")).toBe(
      "standardDesignation_Physiotherapist"
    );
    expect(value("providerSignature")).toBe("Dr A");
  });

  it("does not mix up two open forms", async () => {
    await open(PAGE_2); // one form, with A
    await open(PAGE_2, {}, "2000002"); // another
    await chooseOnPage("provider", "B");
    await open(PAGE_4);
    expect(value("providerSignature")).toBe("Dr A");
    await open(PAGE_4, {}, "2000002");
    expect(value("providerSignature")).toBe("Dr B");
  });

  it("keeps the form's provider when page 2 comes back blank", async () => {
    await savedProviders.setValue([A, { ...B, invoiceNum: "", hstNumber: "" }]);
    await savedLocations.setValue([
      { ...Main, phoneNumber: "", faxNumber: "" },
    ]);
    await open(PAGE_2);
    await chooseOnPage("provider", "B");
    await lastProviderName.setValue("A"); // chosen for another form
    await open(PAGE_2);
    expect(value("invoiceNum")).toBe("");
    expect(menus().provider.value).toBe("B");
  });

  it("switches page 4 too, and warns about page 2", async () => {
    await open(PAGE_2);
    await open(PAGE_4);
    await chooseInSidePanel("provider", "B");
    expect(value("providerSignature")).toBe("Dr B");
    expect(value("standardDesignation")).toBe("standardDesignation_Nurse");
    expect(notice()).toContain("“A”");
    expect(notice()).toContain("Health Professional");

    await open("form8Clinical");
    expect(notice()).toContain("Health Professional");

    // Coming back to page 4 does not undo the choice.
    await open(PAGE_4, {
      providerSignature: "Dr B",
      standardDesignation: "standardDesignation_Nurse",
    });
    expect(value("providerSignature")).toBe("Dr B");
    expect(notice()).toContain("Health Professional");
  });

  it("updates page 2 when it is opened after a switch on page 4", async () => {
    await open(PAGE_2);
    await open(PAGE_4);
    await chooseInSidePanel("provider", "B");
    await open(PAGE_2, {
      invoiceNum: "111",
      HSTRegistrationNumber: "123456789RT0001",
      provStreet: "9 Typed St",
    });
    expect(value("invoiceNum")).toBe("222");
    expect(value("HSTRegistrationNumber")).toBe("");
    expect(value("provStreet")).toBe("9 Typed St");
    expect(menus().provider.value).toBe("B");
    expect(notice()).toBe("");
  });

  it("keeps a typed invoice number when page 2 is updated", async () => {
    await open(PAGE_2);
    await open(PAGE_4);
    await chooseInSidePanel("provider", "B");
    await open(PAGE_2, {
      invoiceNum: "999",
      HSTRegistrationNumber: "123456789RT0001",
    });
    expect(value("invoiceNum")).toBe("999");
    expect(value("HSTRegistrationNumber")).toBe("");
  });

  it("stops warning when page 4 is switched back", async () => {
    await open(PAGE_2);
    await open(PAGE_4);
    await chooseInSidePanel("provider", "B");
    await chooseInSidePanel("provider", "A");
    expect(value("providerSignature")).toBe("Dr A");
    expect(notice()).toBe("");
  });

  it("warns while the signature is not the provider's", async () => {
    await open(PAGE_2);
    await open(PAGE_4);
    await typeSignature("Dr Someone");
    expect(value("providerSignature")).toBe("Dr Someone");
    expect(notice()).toContain("signature");
    await typeSignature("Dr A");
    expect(notice()).toBe("");
  });

  it("does not warn about a designation picked by hand", async () => {
    await savedProviders.setValue([{ ...Other, isDefault: true }]);
    await open(PAGE_2);
    await open(PAGE_4);
    const menu = field("standardDesignation") as HTMLSelectElement;
    menu.value = "standardDesignation_Physiotherapist";
    menu.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(notice()).toBe("");
  });

  it("says nothing when switching before page 4 was filled", async () => {
    await open(PAGE_2);
    await chooseOnPage("provider", "B");
    expect(notice()).toBe("");
  });

  it("warns on every page until page 4 is updated", async () => {
    await open(PAGE_2);
    await open(PAGE_4);
    await open(PAGE_2, { invoiceNum: "111" });
    expect(notice()).toBe("");
    await chooseOnPage("provider", "B");
    expect(notice()).toContain("“A”");
    expect(notice()).toContain("Treatment and RTW");

    await open("form8Clinical");
    expect(notice()).toContain("“A”");

    await open(PAGE_4, signedByA);
    expect(value("providerSignature")).toBe("Dr B");
    expect(value("standardDesignation")).toBe("standardDesignation_Nurse");
    expect(notice()).toBe("");

    await open("form8Clinical");
    expect(notice()).toBe("");
  });

  it("clears page 4's designation when the new provider's is Other", async () => {
    await open(PAGE_2);
    await open(PAGE_4);
    await open(PAGE_2, { invoiceNum: "111" });
    await chooseOnPage("provider", "Other");
    await open(PAGE_4, signedByA);
    const menu = field("standardDesignation") as HTMLSelectElement;
    // Not -1: the browser would leave the field out of what the form sends.
    expect(menu.selectedIndex).toBe(0);
    expect(value("providerSignature")).toBe("Dr B");
  });

  it("stops warning when the first provider is chosen again", async () => {
    await open(PAGE_2);
    await open(PAGE_4);
    await open(PAGE_2, { invoiceNum: "111" });
    await chooseOnPage("provider", "B");
    await chooseOnPage("provider", "A");
    expect(notice()).toBe("");
  });

  it("keeps a typed signature when page 4 is updated, and warns", async () => {
    await open(PAGE_2);
    await open(PAGE_4);
    await open(PAGE_2, { invoiceNum: "111" });
    await chooseOnPage("provider", "B");
    await open(PAGE_4, { ...signedByA, providerSignature: "Dr Someone" });
    expect(value("providerSignature")).toBe("Dr Someone");
    expect(notice()).toContain("signature");
  });

  describe("when the form's provider is not known", () => {
    it("asks on page 4 instead of filling in the default", async () => {
      await open(PAGE_4);
      expect(value("providerSignature")).toBe("");
      expect(value("standardDesignation")).toBe("");
      expect(notice()).toContain("Health Professional");
    });

    it("can be chosen on page 4, with a warning about page 2", async () => {
      await open(PAGE_4);
      await chooseInSidePanel("provider", "B");
      expect(value("providerSignature")).toBe("Dr B");
      expect(notice()).toContain("Health Professional");
      await open(PAGE_2, { invoiceNum: "111" });
      expect(value("invoiceNum")).toBe("222");
      expect(notice()).toBe("");
    });

    it("leaves a signed page 4 alone, without a message", async () => {
      await open(PAGE_4, signedByA);
      expect(value("providerSignature")).toBe("Dr A");
      expect(notice()).toBe("");
    });

    it("asks nothing when no providers are saved", async () => {
      await savedProviders.setValue([]);
      await open(PAGE_4);
      expect(notice()).toBe("");
    });

    it("recognizes the provider on page 2, and warns on a switch", async () => {
      await open(PAGE_2, { invoiceNum: "222" });
      await chooseOnPage("provider", "A");
      // Page 4 may have been filled before Chrome restarted.
      expect(notice()).toContain("“B”");
      await open(PAGE_4);
      expect(value("providerSignature")).toBe("Dr A");
    });
  });
});
