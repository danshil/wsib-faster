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
async function open(page: PageName, values: Record<string, string> = {}) {
  loadPage(page);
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

  it("fills only the blank fields on Form 8's Treatment page", async () => {
    await open("form8TreatmentAndRtw", {
      standardDesignation: "standardDesignation_Physiotherapist",
    });
    expect(value("standardDesignation")).toBe(
      "standardDesignation_Physiotherapist"
    );
    expect(value("providerSignature")).toBe("Dr A");
  });

  it("keeps a designation picked by hand when the profile's is Other", async () => {
    await lastProviderName.setValue("Other");
    await open("form8TreatmentAndRtw", {
      standardDesignation: "standardDesignation_Physiotherapist",
    });
    expect(value("standardDesignation")).toBe(
      "standardDesignation_Physiotherapist"
    );
  });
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

describe("choosing in the side panel on Form 8's Treatment page", () => {
  it("clears the designation when the new provider's is Other", async () => {
    await open("form8TreatmentAndRtw");
    expect(value("standardDesignation")).toBe("standardDesignation_Physician");
    await chooseInSidePanel("provider", "Other");
    const menu = field("standardDesignation") as HTMLSelectElement;
    expect(menu.value).toBe("");
    // Not -1: the browser would leave the field out of what the form sends.
    expect(menu.selectedIndex).toBe(0);
    expect(value("providerSignature")).toBe("Dr B");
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
