/**
 * Editing saved profiles in the side panel and on the settings page: what is
 * saved in one place shows in the other, and typed changes are not lost
 * without a word.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Toaster, toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { browser, type Browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import DataManagement from "@/components/DataManagement";
import Medications from "@/components/Medications";
import ProfileList from "@/components/ProfileList";
import ProfileManager from "@/components/ProfileManager";
import ProviderFields from "@/components/ProviderFields";
import ThemeProvider from "@/components/ui/theme-provider";
import { createBackup } from "@/shared/backup";
import { emptyProvider, providerSummary } from "@/shared/profiles";
import { ProviderSchema, type Provider } from "@/shared/schemas";
import { storageConfig } from "@/shared/storage";

const provider = (profileName: string, extra: Partial<Provider> = {}) => ({
  ...emptyProvider,
  profileName,
  providerName: `Dr ${profileName}`,
  invoiceNum: "222",
  ...extra,
});
const A = provider("A", { isDefault: true });
const B = provider("B");

const providers = storageConfig.savedProviders;
const chosen = storageConfig.lastProviderName;

let root: Root;

/** Lets storage events, form updates and rendering finish. */
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

async function render(ui: ReactNode) {
  root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(async () => root.render(ui));
  await settle();
}

const renderPanel = async () =>
  render(
    <>
      <ProfileManager
        profileType="provider"
        schema={ProviderSchema}
        profilesStorage={providers}
        lastProfileNameStorage={chosen}
        initialProfiles={await providers.getValue()}
        initialSelectedProfileName={await chosen.getValue()}
        emptyProfile={emptyProvider}
      >
        <ProviderFields />
      </ProfileManager>
      <Toaster />
    </>
  );

const renderSettings = () =>
  render(
    <>
      <ProfileList
        profileType="provider"
        schema={ProviderSchema}
        storage={providers}
        lastNameStorage={chosen}
        fields={<ProviderFields />}
        summary={providerSummary}
        emptyProfile={emptyProvider}
      />
      <Toaster />
    </>
  );

const box = (name: string) =>
  document.querySelector<HTMLInputElement>(`input[name="${name}"]`);

const button = (name: string) => {
  const found = [...document.querySelectorAll("button")].find(
    (b) => (b.getAttribute("aria-label") ?? b.textContent?.trim()) === name
  );
  if (!found) throw new Error(`No button "${name}"`);
  return found;
};

async function click(name: string) {
  await act(async () => button(name).click());
  await settle();
}

/** Sets a value the way typing or choosing does, so React notices. */
async function enter(
  field: HTMLInputElement | HTMLSelectElement,
  value: string
) {
  const proto =
    field instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await settle();
}
const type = (name: string, value: string) => enter(box(name)!, value);

/** Chooses in the side panel's own profile menu. */
const choose = (value: string) =>
  enter(
    document.querySelector<HTMLSelectElement>(
      'select[name="providerProfileSelector"]'
    )!,
    value
  );

/** Something saved from another page. */
async function savedElsewhere(list: Provider[]) {
  await act(async () => providers.setValue(list));
  await settle();
}

const page = () => document.body.textContent ?? "";
const saved = async (name: string) =>
  (await providers.getValue()).find((p) => p.profileName === name);

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  fakeBrowser.reset();
  document.body.replaceChildren();
  await providers.setValue([A, B]);
  await chosen.setValue("B");
});

afterEach(async () => {
  await act(async () => {
    toast.dismiss();
    root.unmount();
  });
  vi.unstubAllGlobals();
});

describe.each([
  ["side panel", renderPanel, "Update Provider"],
  [
    "settings page",
    async () => {
      await renderSettings();
      await click("Edit B");
    },
    "Save",
  ],
])("a profile open in the %s and saved elsewhere", (_, open, save) => {
  it("shows the new value and keeps typing in other boxes", async () => {
    await open();
    await type("providerName", "Dr Typed");
    await savedElsewhere([A, { ...B, invoiceNum: "777" }]);

    expect(box("invoiceNum")!.value).toBe("777");
    expect(box("providerName")!.value).toBe("Dr Typed");
    expect(page()).toContain("Invoice Number changed for “B”");

    await click(save);
    expect(await saved("B")).toMatchObject({
      providerName: "Dr Typed",
      invoiceNum: "777",
    });
  });

  it("replaces typing in the box that was saved elsewhere, and says so", async () => {
    await open();
    await type("invoiceNum", "999");
    await savedElsewhere([A, { ...B, invoiceNum: "777" }]);

    expect(box("invoiceNum")!.value).toBe("777");
    expect(page()).toContain("replaced what you had typed");
  });

  it("does not switch the default back", async () => {
    await savedElsewhere([
      { ...A, isDefault: false },
      { ...B, isDefault: true },
    ]);
    await open();
    await type("providerName", "Dr Typed");
    await savedElsewhere([A, B]);
    await click(save);
    expect((await saved("A"))!.isDefault).toBe(true);
    expect((await saved("B"))!.isDefault).toBe(false);
  });

  it("says nothing about its own save", async () => {
    await open();
    await type("invoiceNum", "999");
    await click(save);
    expect((await saved("B"))!.invoiceNum).toBe("999");
    expect(page()).not.toContain("changed for");
    expect(page()).not.toContain("renamed or deleted");
  });

  it("says nothing about its own rename", async () => {
    await open();
    await type("profileName", "B2");
    await click(save);
    expect(await saved("B2")).toBeDefined();
    expect(await saved("B")).toBeUndefined();
    expect(await chosen.getValue()).toBe("B2");
    expect(page()).not.toContain("changed for");
    expect(page()).not.toContain("renamed or deleted");
  });

  it("says when the profile was deleted", async () => {
    await open();
    await type("providerName", "Dr Typed");
    await savedElsewhere([A]);
    expect(page()).toContain("“B” was renamed or deleted");
  });
});

describe("side panel", () => {
  it("resets to the newest saved values", async () => {
    await renderPanel();
    await type("providerName", "Dr Typed");
    await savedElsewhere([A, { ...B, invoiceNum: "777" }]);
    await click("Reset Provider");
    expect(box("providerName")!.value).toBe("Dr B");
    expect(box("invoiceNum")!.value).toBe("777");
  });

  it("follows a rename", async () => {
    await renderPanel();
    await act(async () => chosen.setValue("B2"));
    await savedElsewhere([A, { ...B, profileName: "B2" }]);
    expect(box("profileName")!.value).toBe("B2");
    expect(page()).toContain("“B” is now “B2”");
  });

  it("asks before opening another profile over typed changes", async () => {
    await renderPanel();
    await type("providerName", "Dr Typed");
    await choose("A");
    expect(page()).toContain("Discard your changes to “B”?");
    expect(await chosen.getValue()).toBe("B");

    await click("Keep editing");
    expect(box("providerName")!.value).toBe("Dr Typed");

    await choose("A");
    await click("Discard changes");
    expect(box("providerName")!.value).toBe("Dr A");
    expect(await chosen.getValue()).toBe("A");
  });

  it("opens another profile without asking when nothing was typed", async () => {
    await renderPanel();
    await choose("A");
    expect(box("providerName")!.value).toBe("Dr A");
  });

  it("follows a profile picked on the WSIB form when nothing was typed", async () => {
    await renderPanel();
    await act(async () => chosen.setValue("A"));
    await settle();
    expect(box("providerName")!.value).toBe("Dr A");
  });

  it("keeps typed changes when a profile is picked on the WSIB form", async () => {
    await renderPanel();
    await type("providerName", "Dr Typed");
    await act(async () => chosen.setValue("A"));
    await settle();
    expect(box("providerName")!.value).toBe("Dr Typed");
    expect(page()).toContain("The form now uses “A”");

    // Saving B then leaves the form on the profile picked for it.
    await click("Update Provider");
    expect((await saved("B"))!.providerName).toBe("Dr Typed");
    expect(await chosen.getValue()).toBe("A");
  });

  it("keeps the form's profile when another one is deleted", async () => {
    await savedElsewhere([A, B, provider("C")]);
    await renderPanel();
    await type("providerName", "Dr Typed");
    await act(async () => chosen.setValue("C"));
    await settle();
    await click("Delete Provider");
    await click("Delete");
    expect(await saved("B")).toBeUndefined();
    expect(await chosen.getValue()).toBe("C");
    expect(page()).not.toContain("renamed or deleted");
  });

  describe("tells the form beside it", () => {
    const told = vi.fn();
    beforeEach(() => {
      told.mockReset();
      vi.spyOn(browser.tabs, "query").mockImplementation(async () => [
        { id: 7 } as Browser.tabs.Tab,
      ]);
      vi.spyOn(browser.tabs, "sendMessage").mockImplementation(
        async (...args) => told(...args, await chosen.getValue())
      );
    });
    const useProvider = { type: "useProfile", kind: "provider" };

    it("when a profile is chosen, once the choice is stored", async () => {
      await renderPanel();
      await choose("A");
      expect(told.mock.calls).toEqual([[7, useProvider, "A"]]);
    });

    it("when the profile in use is saved", async () => {
      await renderPanel();
      await type("invoiceNum", "223");
      await click("Update Provider");
      expect(told.mock.calls).toEqual([[7, useProvider, "B"]]);
    });

    it("not for Create New, which keeps the choice until it is saved", async () => {
      await renderPanel();
      await choose("__new__");
      expect(told).not.toHaveBeenCalled();
      expect(await chosen.getValue()).toBe("B");

      await type("profileName", "New");
      await type("providerName", "Dr New");
      await click("Save New Provider");
      expect(told.mock.calls).toEqual([[7, useProvider, "New"]]);
    });

    it("not when a profile is deleted", async () => {
      await renderPanel();
      await click("Delete Provider");
      await click("Delete");
      expect(await saved("B")).toBeUndefined();
      expect(told).not.toHaveBeenCalled();
    });
  });

  it("uses a newly saved profile for the form", async () => {
    await renderPanel();
    await choose("__new__");
    await type("profileName", "New");
    await click("Save New Provider");
    expect(await saved("New")).toBeDefined();
    expect(await chosen.getValue()).toBe("New");
  });
});

describe("settings page", () => {
  it("asks before opening another profile over typed changes", async () => {
    await renderSettings();
    await click("Edit B");
    await type("providerName", "Dr Typed");
    await click("Edit A");
    expect(page()).toContain("Discard your changes?");

    await click("Keep editing");
    expect(box("providerName")!.value).toBe("Dr Typed");

    await click("Add provider");
    await click("Discard changes");
    expect(box("providerName")!.value).toBe("");
  });

  it("opens another profile without asking when nothing was typed", async () => {
    await renderSettings();
    await click("Edit B");
    await click("Edit A");
    expect(box("providerName")!.value).toBe("Dr A");
  });

  it("asks before leaving a half-typed medication", async () => {
    const naproxen = {
      medication: "Naproxen",
      dose: "",
      frequency: "",
      duration: "",
    };
    await storageConfig.savedMedications.setValue([naproxen]);
    await render(<Medications />);
    await click("Edit Naproxen");
    await enter(document.querySelector<HTMLInputElement>("form input")!, "Nap");
    await click("Add medication");
    expect(page()).toContain("Discard your changes?");
    await click("Discard changes");
    expect(document.querySelector<HTMLInputElement>("form input")!.value).toBe(
      ""
    );
  });
});

describe("importing a backup", () => {
  it("keeps what was saved while the question was open", async () => {
    await render(
      <ThemeProvider>
        <DataManagement />
      </ThemeProvider>
    );
    const backup = createBackup("providers", {
      providers: [{ ...B, invoiceNum: "555" }],
      locations: [],
      medications: [],
      settings: {},
    });
    const input = document.querySelector<HTMLInputElement>("#input-file")!;
    Object.defineProperty(input, "files", {
      value: [new File([JSON.stringify(backup)], "backup.json")],
    });
    await act(async () => {
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await settle();
    expect(page()).toContain("Replace profiles with the same name?");

    await savedElsewhere([A, B, provider("C")]);
    await click("Import and replace");

    expect((await providers.getValue()).map((p) => p.profileName)).toEqual([
      "A",
      "B",
      "C",
    ]);
    expect((await saved("B"))!.invoiceNum).toBe("555");
  });
});
