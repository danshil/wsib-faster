/** The help page for pasting from Epic (components/EpicHelp.tsx). */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EpicHelp from "@/components/EpicHelp";

// The owner's SmartPhrase, as tested in their Epic.
const smartPhrase = `First name: @FNAME@
Last name: @LNAME@
Date of birth: @BDAY@
Sex: @SEX@
Phone: @PHONE@
Street: @STREET@
City: @PATCITY@
Postal code: @PATPOSTAL@`;

let root: Root;
const copyButton = () => document.querySelector("button")!;

beforeEach(async () => {
  document.body.innerHTML = "";
  root = createRoot(document.body.appendChild(document.createElement("div")));
  await act(async () => root.render(<EpicHelp />));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

describe("the help page", () => {
  it("shows the SmartPhrase, and where it goes in Epic", () => {
    const blocks = [...document.querySelectorAll("pre")];
    expect(blocks[0]!.textContent).toBe(smartPhrase);
    for (const text of ["My Tools", "My SmartPhrases", "New User SmartPhrase"])
      expect(document.body.textContent).toContain(text);
  });

  it("copies the SmartPhrase", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    await act(async () => copyButton().click());
    expect(writeText).toHaveBeenCalledWith(smartPhrase);
    expect(copyButton().textContent).toBe("Copied");
  });

  it("says so if Chrome does not allow it", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("Not allowed"));
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    await act(async () => copyButton().click());
    expect(document.body.textContent).toContain("Select the text and copy it");
  });
});
