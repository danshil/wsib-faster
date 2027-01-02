/** Pasting a patient's details from Epic (features/epic-paste.ts). */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { runFeatures } from "@/features";
import defaultValues from "@/features/default-values";
import epicPaste from "@/features/epic-paste";
import { FILLED_CLASS } from "@/features/filled";
import { epicExample, epicSmartPhrase } from "@/shared/epic-block";
import { addPortalProvinceScript, loadPage, makeReadOnly } from "./portal";

// A made-up patient, as the owner's SmartPhrase prints it.
const block = `First name: Jane
Last name: Sample
Date of birth: 21/12/1955
Sex: female
Phone: 416-555-0100
Street: 100 Example St, Unit 1
City: Toronto
Postal code: A1A 1A1`;
/** The block with one line changed (or taken out). */
const withLine = (label: string, line: string | undefined) =>
  block
    .split("\n")
    .flatMap((l) =>
      l.startsWith(`${label}:`) ? (line === undefined ? [] : [line]) : [l]
    )
    .join("\n");

const box = () => document.getElementById("wsib-faster-epic-paste");
const area = () => box()!.querySelector("textarea")!;
const message = () => box()!.querySelector('[role="status"]')!.textContent;
const value = (name: string) =>
  document.querySelector<HTMLInputElement>(`[name="dataElements(${name})"]`)!
    .value;
const sex = () =>
  document.querySelector<HTMLInputElement>(
    'input[name="dataElements(sex)"]:checked'
  )?.value;
const undo = () =>
  document
    .getElementById("wsib-faster-filled")!
    .querySelector("button")!
    .click();

function paste(text: string) {
  const event = new Event("paste", { bubbles: true, cancelable: true });
  Object.assign(event, { clipboardData: { getData: () => text } });
  area().dispatchEvent(event);
  return event;
}

beforeEach(() => fakeBrowser.reset());
afterEach(() => vi.restoreAllMocks());

describe("where the box is", () => {
  it.each(["form8WorkerDetails", "fafWorkerDetails"] as const)(
    "is on %s, outside the portal's form",
    async (page) => {
      loadPage(page);
      await epicPaste.run({});
      expect(box()).not.toBeNull();
      expect(box()!.closest("form")).toBeNull();
      expect(area().name).toBe("");
    }
  );

  it.each(["formSearch", "form8HealthProfessional", "form8Clinical"] as const)(
    "is not on %s",
    async (page) => {
      loadPage(page);
      await epicPaste.run({});
      expect(box()).toBeNull();
    }
  );

  it("is not on a form shown for review", async () => {
    loadPage("form8WorkerDetails");
    makeReadOnly();
    await runFeatures({});
    expect(box()).toBeNull();
  });
});

describe("pasting the block", () => {
  it("fills Form 8", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    paste(block);
    expect(value("PatientFirstName")).toBe("Jane");
    expect(value("PatientLastName")).toBe("Sample");
    expect(value("dateOfBirth")).toBe("12/21/1955");
    expect(sex()).toBe("sex_F");
    expect(value("phoneNumber")).toBe("416-555-0100");
    expect(value("street")).toBe("100 Example St, Unit 1");
    expect(value("city")).toBe("Toronto");
    expect(value("postalCode")).toBe("A1A 1A1");
    expect(message()).toBe("8 of 8 items filled in.");
  });

  it("fills the FAF, which does not ask for the sex", async () => {
    loadPage("fafWorkerDetails");
    await epicPaste.run({});
    paste(block);
    expect(value("PatientFirstName")).toBe("Jane");
    expect(value("PatientLastName")).toBe("Sample");
    expect(value("dateOfBirth")).toBe("12/21/1955");
    expect(value("workerPhoneNumber")).toBe("416-555-0100");
    expect(value("workerStreet")).toBe("100 Example St, Unit 1");
    expect(value("workerCity")).toBe("Toronto");
    expect(value("workerPostalCode")).toBe("A1A 1A1");
    expect(value("employerStreet")).toBe("");
    expect(value("employerCity")).toBe("");
    expect(message()).toBe("7 of 7 items filled in.");
  });

  it("takes other lines, line endings, capitals, spaces and order", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    const lines = block.replace("First name:", "  FIRST  NAME :\u00a0");
    paste(["WSIB1", "", ...lines.split("\n").reverse()].join("\r\n"));
    expect(value("PatientFirstName")).toBe("Jane");
    expect(message()).toBe("8 of 8 items filled in.");
  });

  it("tells the portal about each change", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    const changed: string[] = [];
    document.addEventListener("change", (event) =>
      changed.push((event.target as HTMLInputElement).name)
    );
    paste(block);
    for (const name of ["PatientLastName", "dateOfBirth", "sex", "postalCode"])
      expect(changed).toContain(`dataElements(${name})`);
  });

  it("changes & to and", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    paste(withLine("Street", "Street: King & Main"));
    expect(value("street")).toBe("King and Main");
  });

  it("fills nothing from other text", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    paste("Some other note");
    expect(value("PatientFirstName")).toBe("");
    expect(message()).toContain("Nothing filled in");
  });
});

describe("a second patient", () => {
  const secondBlock = `First name: Sam
Last name: Example
Date of birth: 01/02/1990
Sex: Male
Phone:
Street: 2 Test Rd
City: Ottawa
Postal code: K1A 0B1`;

  it("replaces the first, and blank lines empty their boxes", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    paste(block);
    paste(secondBlock);
    expect(value("PatientFirstName")).toBe("Sam");
    expect(value("dateOfBirth")).toBe("02/01/1990");
    expect(sex()).toBe("sex_M");
    expect(value("phoneNumber")).toBe("");
    expect(message()).toContain("7 of 8 items filled in.");
    expect(message()).toContain("Phone: blank in Epic");
  });

  it("leaves an item with no line alone, and names it", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    paste(block);
    paste(withLine("Phone", undefined));
    expect(value("phoneNumber")).toBe("416-555-0100");
    expect(message()).toContain("Phone: not in the pasted text, not changed");
  });
});

describe("what does not fit is left empty and named", () => {
  it.each([
    ["Date of birth", "12/21/1955", "dateOfBirth"],
    ["Date of birth", "31/02/1955", "dateOfBirth"],
    ["Date of birth", "21/12/55", "dateOfBirth"],
    ["Date of birth", "21/12/2999", "dateOfBirth"],
    ["Street", "1234 A Very Long Example Street, Unit 1", "street"],
    ["First name", "Maximiliana-Josephine", "PatientFirstName"],
    ["City", "<b>Toronto", "city"],
  ])("%s: %s", async (label, text, name) => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    paste(block); // so there is something to empty
    paste(withLine(label, `${label}: ${text}`));
    expect(value(name)).toBe("");
    expect(message()).toContain("7 of 8 items filled in.");
    expect(message()).toContain(`${label}: `);
    expect(message()).not.toContain(text); // no patient details in the message
  });

  it("a sex the form has no answer for", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    paste(block);
    paste(withLine("Sex", "Sex: unknown"));
    expect(sex()).toBeUndefined();
    expect(message()).toContain("Sex: ");
  });

  it("the FAF takes a longer street than Form 8", async () => {
    loadPage("fafWorkerDetails");
    await epicPaste.run({});
    paste(
      withLine("Street", "Street: 1234 A Very Long Example Street, Unit 1")
    );
    expect(value("workerStreet")).toBe(
      "1234 A Very Long Example Street, Unit 1"
    );
  });
});

describe("the help page's text", () => {
  it("has an example that the box reads in full", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    paste(epicExample);
    expect(message()).toBe("8 of 8 items filled in.");
  });

  it("pasted itself, before Epic filled it in, changes nothing", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    paste(block);
    paste(epicSmartPhrase);
    expect(value("PatientFirstName")).toBe("Jane");
    expect(message()).toContain("Nothing filled in");
    expect(message()).toContain("SmartPhrase itself");
  });

  it("is never filled in, even if only one SmartLink is left", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    paste(withLine("Phone", "Phone: @PHONE@"));
    expect(value("phoneNumber")).toBe("");
    expect(message()).toContain("Phone: not filled in by Epic");
  });

  it("opens from a link in the box", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    const send = vi
      .spyOn(fakeBrowser.runtime, "sendMessage")
      .mockResolvedValue(undefined);
    const link = box()!.querySelector("button")!;
    expect(link.type).toBe("button");
    link.click();
    expect(send).toHaveBeenCalledWith({ type: "openEpicHelp" });
  });
});

describe("the province", () => {
  async function pasteWithPostalCode(code: string) {
    loadPage("form8WorkerDetails");
    addPortalProvinceScript();
    await defaultValues.run({});
    await epicPaste.run({});
    paste(withLine("Postal code", `Postal code: ${code}`));
    expect(value("province")).toBe("ON");
  }

  it("is questioned when the postal code is from elsewhere", async () => {
    await pasteWithPostalCode("H2X 1Y4");
    expect(message()).toContain("Province: ");
  });

  it("is not when it is from Ontario", async () => {
    await pasteWithPostalCode("M5V 2T6");
    expect(message()).not.toContain("Province: ");
  });
});

describe("undo", () => {
  it("marks what was filled, and puts back what was there", async () => {
    loadPage("form8WorkerDetails");
    document.querySelector<HTMLInputElement>(
      '[name="dataElements(city)"]'
    )!.value = "Ottawa";
    await epicPaste.run({});
    paste(block);
    expect(document.querySelectorAll(`.${FILLED_CLASS}`)).toHaveLength(8);
    undo();
    expect(value("city")).toBe("Ottawa");
    expect(value("PatientFirstName")).toBe("");
    expect(value("dateOfBirth")).toBe("");
    expect(sex()).toBeUndefined();
    undo(); // "Fill again"
    expect(value("dateOfBirth")).toBe("12/21/1955");
    expect(sex()).toBe("sex_F");
  });

  it("puts back the other sex if that was chosen", async () => {
    loadPage("form8WorkerDetails");
    document.querySelector<HTMLInputElement>('[value="sex_M"]')!.checked = true;
    await epicPaste.run({});
    paste(block);
    expect(sex()).toBe("sex_F");
    undo();
    expect(sex()).toBe("sex_M");
  });
});

describe("nothing is kept", () => {
  it("never puts the text in the box, and stores, sends and logs nothing", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    const spies = [
      vi.spyOn(Storage.prototype, "setItem"),
      vi.spyOn(fakeBrowser.storage.local, "set"),
      vi.spyOn(fakeBrowser.storage.session, "set"),
      vi.spyOn(fakeBrowser.runtime, "sendMessage"),
      vi.spyOn(globalThis, "fetch"),
      vi.spyOn(console, "log"),
    ];
    const cookie = document.cookie;
    expect(paste(block).defaultPrevented).toBe(true);
    expect(area().value).toBe("");
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    expect(document.cookie).toBe(cookie);
  });

  it("takes no typing", async () => {
    loadPage("form8WorkerDetails");
    await epicPaste.run({});
    const typing = new Event("beforeinput", {
      bubbles: true,
      cancelable: true,
    });
    area().dispatchEvent(typing);
    expect(typing.defaultPrevented).toBe(true);
  });
});
