/**
 * The date keys, run beside the calendar the portal uses. It rewrites a date
 * box as it closes, so the order of the two matters.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import dateShortcuts, { completeDate } from "@/features/date-shortcuts";
import { loadPage, type PageName } from "./portal";

interface Calendar {
  (selector: string): { datepicker(options: object): void };
}
let calendar: Calendar;

beforeAll(() => {
  // jQuery asks for the size of an element to know if it is visible, and the
  // test DOM has no layout. The calendar is in the page only while it is open.
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
    function (this: HTMLElement) {
      return this.isConnected ? 100 : 0;
    }
  );
  const { resolve } = createRequire(import.meta.url);
  const run = (file: string) =>
    new Function(readFileSync(resolve(file), "utf8")).call(window);
  run("jquery/dist/jquery.js");
  run("bootstrap-datepicker/dist/js/bootstrap-datepicker.js");
  calendar = (window as unknown as { jQuery: Calendar }).jQuery;
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 22, 21)); // 9 pm: already the 23rd in UTC
});
afterEach(() => vi.useRealTimers());

/** Opens a page with its calendar and the date shortcuts, and enters a box. */
async function enter(page: PageName, id: string, withShortcuts = true) {
  loadPage(page);
  const box = document.querySelector<HTMLInputElement>(`#${id}`)!;
  box.value = "";
  calendar(`#${id}`).datepicker({
    startDate: "01/01/1910",
    endDate: "12/31/2030",
    autoclose: true,
  });
  if (withShortcuts) await dateShortcuts.run({});
  box.focus();
  expect(document.querySelector(".datepicker")).not.toBeNull();

  const press = (key: string, options: KeyboardEventInit = {}) => {
    const keyCode =
      { Tab: 9, Enter: 13 }[key] ?? key.toUpperCase().charCodeAt(0);
    const init = { key, bubbles: true, cancelable: true, ...options };
    const event = (type: string) =>
      Object.defineProperty(new KeyboardEvent(type, init), "keyCode", {
        value: keyCode,
      });
    if (box.dispatchEvent(event("keydown")) && key.length === 1)
      box.setRangeText(key, box.selectionStart!, box.selectionEnd!, "end");
    box.dispatchEvent(event("keyup"));
  };
  return {
    box,
    press,
    type: (text: string) => [...text].forEach((key) => press(key)),
    pointer(target: Element) {
      for (const type of ["pointerdown", "mousedown", "mouseup", "click"])
        target.dispatchEvent(
          new MouseEvent(type, { bubbles: true, cancelable: true })
        );
    },
  };
}
const service = (withShortcuts?: boolean) =>
  enter("form8HealthProfessional", "serviceDate", withShortcuts);
const appointment = () => enter("form8TreatmentAndRtw", "nextAppointmentDT");

describe("date keys beside the portal's calendar", () => {
  it("the calendar alone turns 6/3 into today", async () => {
    const { box, type, press } = await service(false);
    type("6/3");
    press("Tab");
    expect(box.value).toBe("12/22/2026");
  });

  it.each([
    ["t", "12/22/2026"],
    ["T", "12/22/2026"],
    ["y", "12/21/2026"],
  ])("%s fills in the date at once", async (key, date) => {
    const { box, press } = await service();
    const change = vi.fn();
    box.addEventListener("change", change);
    press(key);
    expect(box.value).toBe(date);
    expect(change).toHaveBeenCalled();
    press("Tab");
    expect(box.value).toBe(date);
  });

  it("changes its mind: t, then y, then a typed date", async () => {
    const { box, press, type } = await service();
    press("t");
    press("y");
    expect(box.value).toBe("12/21/2026");
    type("6/3");
    press("Tab");
    expect(box.value).toBe("06/03/2026");
  });

  it("leaves t alone after other text, and with Ctrl", async () => {
    const { box, press, type } = await service();
    press("t", { ctrlKey: true, cancelable: false });
    expect(box.value).not.toBe("12/22/2026");
    box.value = "";
    type("6t");
    expect(box.value).toBe("6t");
  });

  it.each(["Tab", "Enter"])("completes 6/3 on %s", async (key) => {
    const { box, press, type } = await service();
    type("6/3");
    press(key);
    expect(box.value).toBe("06/03/2026");
  });

  it("completes 6/3 on a click elsewhere, and the calendar closes", async () => {
    const { box, type, pointer } = await service();
    type("6/3");
    pointer(document.body);
    expect(box.value).toBe("06/03/2026");
    expect(document.querySelector(".datepicker")).toBeNull();
  });

  it("a day picked in the calendar wins over the text", async () => {
    const { box, type, pointer } = await service();
    type("6/3");
    const day = [...document.querySelectorAll(".datepicker-days td.day")].find(
      (td) => td.textContent === "15" && td.className === "day"
    )!;
    pointer(day);
    expect(box.value).toBe("12/15/2026");
  });

  it("looks forward in the next appointment", async () => {
    const { box, press, type } = await appointment();
    type("6/3");
    press("Tab");
    expect(box.value).toBe("06/03/2027");
  });

  it("completes only eight digits in the date of birth", async () => {
    const { box, press, type } = await enter(
      "form8WorkerDetails",
      "dateOfBirth"
    );
    press("t");
    expect(box.value).toBe("t");
    box.value = "";
    type("06031985");
    press("Tab");
    expect(box.value).toBe("06/03/1985");
  });

  it("never changes a read-only box", async () => {
    const { box, press } = await service();
    box.readOnly = true;
    press("t");
    expect(box.value).not.toBe("12/22/2026");
  });
});

describe("completeDate", () => {
  it.each([
    ["+7", "past", "12/29/2026"],
    ["+1", "future", "12/23/2026"],
    ["-3", "past", "12/19/2026"],
    ["6/3", "past", "06/03/2026"],
    ["6-3", "past", "06/03/2026"],
    ["12/22", "past", "12/22/2026"],
    ["12/23", "past", "12/23/2025"],
    ["12/22", "future", "12/22/2026"],
    ["1/5", "future", "01/05/2027"],
    ["2/29", "past", "02/29/2024"],
    ["2/29", "future", "02/29/2028"],
    ["6/3/26", "past", "06/03/2026"],
    [" 06032026 ", "past", "06/03/2026"],
  ] as const)("%s (%s) is %s", (text, direction, date) => {
    expect(completeDate(text, direction)).toBe(date);
  });

  it.each([
    "",
    "6",
    "13/45",
    "2/30",
    "6/3/2026",
    "13452026",
    "06030012",
    "+1w",
    "junk",
  ])("leaves %j to the portal", (text) =>
    expect(completeDate(text, "past")).toBeUndefined()
  );

  it.each(["6/3", "6/3/85", "+7"])(
    "does not guess a birth date from %s",
    (text) => expect(completeDate(text, "birth")).toBeUndefined()
  );
});
