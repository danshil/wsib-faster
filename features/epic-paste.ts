import { browser } from "wxt/browser";
import { defineFeature } from "./define";
import { completeDate, setDate } from "./date-shortcuts";
import { boxFor, trackFilling, type Box } from "./filled";
import { withAnd } from "./invalid-characters";
import { byDataElement, workerFields } from "@/portal/fields";
import { epicLines, type EpicItem } from "@/shared/epic-block";

const BOX_ID = "wsib-faster-epic-paste";
const WIDTH = 210;
const MARGIN = 12;

const labels = Object.fromEntries(
  epicLines.map(({ item, label }) => [item, label])
) as Record<EpicItem, string>;
const items = epicLines.map(({ item }) => item);

/** What goes in the form, or why nothing does. */
type Result = { value: string } | { problem: string };

/** The fields for an item on this page: two for the sex, else one or none. */
const fieldsFor = (item: keyof typeof workerFields) => [
  ...document.querySelectorAll<HTMLInputElement>(
    workerFields[item].map(byDataElement).join(", ")
  ),
];

const normalize = (text: string) =>
  text.replace(/\s+/g, " ").trim().toLowerCase();

/** The text after each known label. Other lines are ignored. */
function readBlock(text: string) {
  const found: Partial<Record<EpicItem, string>> = {};
  for (const line of text.split(/\r\n|\r|\n/)) {
    const [, label = "", value = ""] = /^([^:]*):(.*)$/.exec(line) ?? [];
    const item = items.find((i) => normalize(labels[i]) === normalize(label));
    if (item) found[item] = value.trim();
  }
  return found;
}

/** Epic's DD/MM/YYYY as the portal's MM/DD/YYYY. */
function birthDate(text: string): Result {
  const [, day, month, year] = /^(\d\d?)\/(\d\d?)\/(\d{4})$/.exec(text) ?? [];
  const date =
    day &&
    month &&
    completeDate(
      `${month.padStart(2, "0")}${day.padStart(2, "0")}${year}`,
      "birth"
    );
  return date && new Date(date) <= new Date()
    ? { value: date }
    : { problem: "not a past date written DD/MM/YYYY" };
}

/** A SmartLink Epic has not replaced, e.g. "@FNAME@". */
const isSmartLink = (text: string) => /^@.*@$/.test(text);

function convert(
  item: EpicItem,
  text: string,
  field: HTMLInputElement
): Result {
  if (!text) return { problem: "blank in Epic" };
  if (isSmartLink(text)) return { problem: "not filled in by Epic" };
  if (item === "dateOfBirth") return birthDate(text);
  if (item === "sex") {
    if (/^(f|female)$/i.test(text)) return { value: "sex_F" };
    if (/^(m|male)$/i.test(text)) return { value: "sex_M" };
    return { problem: "the form has only M and F" };
  }
  const value = withAnd(text);
  if (/[<>]/.test(value)) return { problem: "has < or >" };
  // Set by script, a value could go over the limit the portal expects.
  return field.maxLength >= 0 && value.length > field.maxLength
    ? { problem: `over ${field.maxLength} characters` }
    : { value };
}

/** One answer of a question with radio buttons, as something to fill. */
const radioBox = (field: HTMLInputElement): Box => ({
  field,
  read: () => (field.checked ? field.value : ""),
  write: (value) => {
    if (field.checked === (value !== "")) return;
    field.checked = value !== "";
    field.dispatchEvent(new Event("change", { bubbles: true }));
  },
});

function boxesFor(item: EpicItem): Box[] {
  const fields = fieldsFor(item);
  if (item === "sex") return fields.map(radioBox);
  if (item === "dateOfBirth")
    return fields.map((field) => ({
      ...boxFor(field),
      write: (value) => setDate(field, value),
    }));
  return fields.map(boxFor);
}

/** Ontario's postal codes start with K, L, M, N or P. */
const provinceLooksWrong = (postalCode: string | undefined) =>
  fieldsFor("province")[0]?.value === "ON" &&
  /^[A-Z]\d[A-Z]/i.test(postalCode ?? "") &&
  !/^[KLMNP]/i.test(postalCode ?? "");

/**
 * Fills the form from the pasted block, and returns what to tell the user.
 * The messages name items, never their values.
 */
function fillFrom(text: string): string[] {
  const block = readBlock(text);
  if (Object.keys(block).length === 0)
    return [
      "Nothing filled in: the text has no lines such as “First name: Jane”.",
    ];

  if (Object.values(block).every(isSmartLink))
    return [
      "Nothing filled in: this is the SmartPhrase itself. Use it in the patient’s chart, then copy the result.",
    ];

  const onPage = items.filter((item) => fieldsFor(item).length > 0);
  const problems: string[] = [];
  const writes: (() => void)[] = [];
  let filled = 0;
  for (const item of onPage) {
    const text = block[item];
    if (text === undefined) {
      problems.push(`${labels[item]}: not in the pasted text, not changed`);
      continue;
    }
    const result = convert(item, text, fieldsFor(item)[0]!);
    if ("value" in result) filled++;
    else problems.push(`${labels[item]}: ${result.problem}`);
    // What can't be used empties the box: it may hold another patient's.
    const value = "value" in result ? result.value : "";
    for (const box of boxesFor(item))
      writes.push(() =>
        box.write(item === "sex" && box.field.value !== value ? "" : value)
      );
  }
  trackFilling(onPage.flatMap(boxesFor), () =>
    writes.forEach((write) => write())
  );

  if (provinceLooksWrong(block.postalCode))
    problems.push("Province: Ontario, but the postal code is from elsewhere");
  return [`${filled} of ${onPage.length} items filled in.`, ...problems];
}

/** Where the form's boxes, and the buttons beside them, end on the right. */
function rightEdgeOfForm() {
  const controls = document.querySelectorAll(
    '[name^="dataElements("]:not([type="hidden"]), [name^="dataElements("] ~ button'
  );
  return Math.max(
    0,
    ...[...controls].map((el) => el.getBoundingClientRect().right)
  );
}

/**
 * Adds the "Paste from Epic" box beside the form. It is outside the portal's
 * form and has no name, so the portal never gets it. The pasted text is read
 * from the paste itself and never put in the box. Keep it that way: no
 * patient details in storage, messages or logs.
 */
export function addEpicPaste() {
  const firstName = fieldsFor("firstName")[0];
  if (!firstName || document.getElementById(BOX_ID)) return;

  const box = Object.assign(document.createElement("details"), {
    id: BOX_ID,
    className: "defaulttext",
    style: [
      "position: fixed",
      `right: ${MARGIN}px`,
      "z-index: 2",
      "box-sizing: border-box",
      `max-width: ${WIDTH}px`,
      "padding: 6px 8px",
      "background: #f2eef5",
      "border: 1px solid #d8d8d8",
      "border-left: 4px solid #4b286d",
      "border-radius: 4px",
    ].join(";"),
  });
  const title = Object.assign(document.createElement("summary"), {
    className: "defaulttext_bold",
    textContent: "Paste from Epic",
    style: "color: #4b286d; cursor: pointer;",
  });
  const area = Object.assign(document.createElement("textarea"), {
    className: "defaulttext",
    placeholder: "Click here and paste. Nothing is stored.",
    rows: 3,
    autocomplete: "off",
    spellcheck: false,
    style:
      "box-sizing: border-box; width: 100%; margin: 6px 0 0; resize: none;",
  });
  area.setAttribute("aria-label", "Paste the patient's details from Epic");
  const status = Object.assign(document.createElement("div"), {
    role: "status",
  });
  const help = Object.assign(document.createElement("button"), {
    type: "button",
    textContent: "How do I set this up?",
    title: "Opens the instructions in a new tab.",
    style: [
      "display: block",
      "margin-top: 6px",
      "padding: 0",
      "background: none",
      "border: 0",
      "color: #4b286d",
      "font: inherit",
      "text-decoration: underline",
      "cursor: pointer",
    ].join(";"),
  });
  help.addEventListener("click", () => {
    try {
      browser.runtime.sendMessage({ type: "openEpicHelp" }).catch(() => {});
    } catch {
      // The extension was reloaded; this page's copy can no longer reach it.
    }
  });
  box.append(title, area, status, help);

  /** Level with the form's first box, and open only if the margin has room. */
  const place = () => {
    const fits = innerWidth - rightEdgeOfForm() >= WIDTH + 2 * MARGIN;
    box.open = fits;
    box.style.width = fits ? `${WIDTH}px` : "";
    const top = firstName.getBoundingClientRect().top;
    box.style.top = `${Math.max(MARGIN, top)}px`;
  };

  area.addEventListener("paste", (event) => {
    event.preventDefault();
    const lines = fillFrom(event.clipboardData?.getData("text/plain") ?? "");
    status.replaceChildren(
      ...lines.map((textContent) =>
        Object.assign(document.createElement("div"), {
          textContent,
          style: "margin-top: 6px;",
        })
      )
    );
  });
  // Nothing typed or dropped stays in it either.
  area.addEventListener("beforeinput", (event) => event.preventDefault());

  document.body.append(box);
  place();
  window.addEventListener("resize", place);
}

export default defineFeature({
  id: "epicPaste",
  label: "Paste patient details from Epic",
  description:
    "Adds a box beside the Worker Details page that fills it in from a pasted SmartPhrase. Nothing is stored.",
  group: "fill",
  defaultEnabled: true,
  editsForm: true,
  run: addEpicPaste,
});
