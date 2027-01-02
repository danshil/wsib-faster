/**
 * The background worker's message handling (entrypoints/background/scripts.ts).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { browser, type Browser } from "wxt/browser";
import { handleMessage, openSidePanel } from "@/entrypoints/background/scripts";
import { PORTAL, isPortalUrl } from "@/entrypoints/background/config";
import background from "@/entrypoints/background";
import contentScript from "@/entrypoints/content";
import config from "@/wxt.config";

beforeEach(() => {
  fakeBrowser.reset();
  vi.restoreAllMocks();
});

/**
 * Code the background shares with the side panel or the settings page is
 * bundled with React, which crashes the background as it starts: nothing it
 * does would work, and only the built extension shows it.
 */
describe("the background's own code", () => {
  const root = join(import.meta.dirname, "..");
  const importsIn = (folder: string) =>
    readdirSync(join(root, folder), { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file))
      .flatMap((file) =>
        [
          ...readFileSync(join(root, folder, file), "utf8").matchAll(
            /\bfrom\s+"([^"]+)"/g
          ),
        ].map(([, from]) => from!)
      );

  it("uses only WXT and its own files", () => {
    for (const from of importsIn("entrypoints/background"))
      expect(from).toMatch(/^(wxt\/|\.\/)/);
  });

  it("is not used by the pages", () => {
    for (const from of [...importsIn("components"), ...importsIn("shared")])
      expect(from).not.toContain("entrypoints/background");
  });
});

describe("openSidePanel", () => {
  it("opens the side panel for the tab", async () => {
    const open = vi.spyOn(browser.sidePanel, "open").mockResolvedValue();
    const options = vi
      .spyOn(browser.runtime, "openOptionsPage")
      .mockResolvedValue();
    await openSidePanel(7);
    expect(open).toHaveBeenCalledWith({ tabId: 7 });
    expect(options).not.toHaveBeenCalled();
  });

  it("opens the side panel, or settings if it cannot", async () => {
    vi.spyOn(browser.sidePanel, "open").mockRejectedValue(
      new Error("No user gesture")
    );
    const options = vi
      .spyOn(browser.runtime, "openOptionsPage")
      .mockResolvedValue();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await openSidePanel(7);
    expect(options).toHaveBeenCalledOnce();
  });
});

describe("handleMessage", () => {
  const fromTab = { tab: { id: 7 } } as Browser.runtime.MessageSender;

  it("opens the side panel for the tab that asked, at once", () => {
    const open = vi.spyOn(browser.sidePanel, "open").mockResolvedValue();
    handleMessage({ type: "openSidePanel" }, fromTab);
    // Called synchronously: Chrome only opens the panel during the click.
    expect(open).toHaveBeenCalledWith({ tabId: 7 });
  });

  it("opens the Epic help page in a tab beside the form", () => {
    const create = vi
      .spyOn(browser.tabs, "create")
      .mockResolvedValue(undefined);
    handleMessage({ type: "openEpicHelp" }, {
      tab: { id: 7, index: 2 },
    } as Browser.runtime.MessageSender);
    expect(create).toHaveBeenCalledWith({
      url: browser.runtime.getURL("/epic-help.html"),
      index: 3,
      openerTabId: 7,
    });
  });

  it("ignores other messages", () => {
    const open = vi.spyOn(browser.sidePanel, "open").mockResolvedValue();
    handleMessage({ type: "somethingElse" }, fromTab);
    handleMessage("openSidePanel", fromTab);
    handleMessage({ type: "openSidePanel" }, {});
    expect(open).not.toHaveBeenCalled();
  });
});

describe("portal hosts", () => {
  it("knows the portal's two hosts and nothing else", () => {
    expect(
      isPortalUrl("https://providerportal.telushealth.com/disclaimer")
    ).toBe(true);
    expect(
      isPortalUrl("https://hsmportal.telushealth.com/reports/GenericForm.do")
    ).toBe(true);
    expect(isPortalUrl("https://www.telushealth.com/")).toBe(false);
    expect(isPortalUrl("chrome://newtab/")).toBe(false);
  });

  it("runs the content script on the portal's hosts only", () => {
    expect(contentScript.matches).toEqual(PORTAL.MATCHES);
  });
});

describe("without the tabs permission", () => {
  type Clicked = (tab: Browser.tabs.Tab) => Promise<unknown>;
  type Updated = (
    id: number,
    change: { status?: string; url?: string },
    tab: Browser.tabs.Tab
  ) => Promise<unknown>;
  const tab = (id: number, url?: string) =>
    ({ id, url, windowId: 1 }) as Browser.tabs.Tab;

  /** Starts the background worker; `portalTab` is a portal tab already open. */
  function start(portalTab?: Browser.tabs.Tab) {
    const calls = {
      panel: vi.fn(async () => {}),
      update: vi.fn(async () => {}),
      create: vi.fn(async () => tab(99)),
    };
    let clicked!: Clicked;
    let updated!: Updated;
    vi.spyOn(browser.sidePanel, "setPanelBehavior").mockResolvedValue();
    vi.spyOn(browser.sidePanel, "setOptions").mockImplementation(calls.panel);
    vi.spyOn(browser.storage.session, "setAccessLevel").mockResolvedValue();
    vi.spyOn(browser.tabs, "query").mockImplementation(async () =>
      portalTab ? [portalTab] : []
    );
    vi.spyOn(browser.tabs, "update").mockImplementation(calls.update as never);
    vi.spyOn(browser.tabs, "create").mockImplementation(calls.create as never);
    vi.spyOn(browser.windows, "update").mockImplementation(
      (async () => {}) as never
    );
    vi.spyOn(browser.tabs.onUpdated, "addListener").mockImplementation(
      ((listener: Updated) => (updated = listener)) as never
    );
    vi.spyOn(browser.action.onClicked, "addListener").mockImplementation(
      ((listener: Clicked) => (clicked = listener)) as never
    );
    background.main();
    return { ...calls, clicked, updated };
  }

  it("asks only for the portal's two sites", () => {
    const manifest = (config.manifest as () => Record<string, unknown>)();
    expect(manifest.permissions).not.toContain("tabs");
    expect(manifest.permissions).toContain("activeTab");
    expect(manifest.host_permissions).toEqual(PORTAL.MATCHES);
  });

  it("allows the side panel on the portal", async () => {
    const { updated, panel } = start();
    await updated(7, { status: "loading" }, tab(7, PORTAL.HOME));
    expect(panel).toHaveBeenCalledWith(
      expect.objectContaining({ tabId: 7, enabled: true })
    );
  });

  it("closes it when the tab leaves, though Chrome hides the new address", async () => {
    const { updated, panel } = start();
    await updated(7, { status: "loading" }, tab(7));
    expect(panel).toHaveBeenCalledWith(
      expect.objectContaining({ tabId: 7, enabled: false })
    );
  });

  it("button: switches to a portal tab that is already open", async () => {
    const { clicked, update, create } = start(tab(3, PORTAL.HOME));
    await clicked(tab(7, "https://example.com/"));
    expect(update).toHaveBeenCalledExactlyOnceWith(3, { active: true });
    expect(create).not.toHaveBeenCalled();
  });

  it("button: opens the portal in a new or blank tab, whose address is hidden", async () => {
    const { clicked, update, create } = start();
    await clicked(tab(7));
    expect(update).toHaveBeenCalledExactlyOnceWith(7, { url: PORTAL.HOME });
    expect(create).not.toHaveBeenCalled();
  });

  it("button: leaves another site alone and opens a new tab", async () => {
    const { clicked, update, create } = start();
    await clicked(tab(7, "https://example.com/"));
    expect(update).not.toHaveBeenCalled();
    expect(create).toHaveBeenCalledExactlyOnceWith({ url: PORTAL.HOME });
  });
});
