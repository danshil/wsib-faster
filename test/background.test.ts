/**
 * The background worker's message handling (entrypoints/background/scripts.ts).
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { browser, type Browser } from "wxt/browser";
import { handleMessage, openSidePanel } from "@/entrypoints/background/scripts";

beforeEach(() => {
  fakeBrowser.reset();
  vi.restoreAllMocks();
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

  it("ignores other messages", () => {
    const open = vi.spyOn(browser.sidePanel, "open").mockResolvedValue();
    handleMessage({ type: "somethingElse" }, fromTab);
    handleMessage("openSidePanel", fromTab);
    handleMessage({ type: "openSidePanel" }, {});
    expect(open).not.toHaveBeenCalled();
  });
});
