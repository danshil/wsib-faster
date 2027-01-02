/**
 * Marks the boxes WSIB Faster filled on this page, and offers to undo them.
 * Kept in memory only: the portal reloads the page on every step.
 */
import autoFill from "@/utils/autoFill";

export const FILLED_CLASS = "wsib-faster-filled";
const BAR_ID = "wsib-faster-filled";
const STYLE_ID = "wsib-faster-filled-style";

export interface Box {
  field: HTMLInputElement | HTMLSelectElement;
  read: () => string;
  write: (value: string) => void;
}

interface FilledBox extends Box {
  before: string;
  after: string;
}

let boxes: FilledBox[] = [];
let undone = false;
/** True while WSIB Faster itself changes the form. */
let filling = false;

/** A text box or menu, as something to fill. */
export const boxFor = (field: Box["field"]): Box => ({
  field,
  read: () => field.value,
  write: (value) => autoFill(field.name, value, { overwrite: true }),
});

/**
 * Runs `fill`, which may change any of `candidates`, and marks what changed.
 * List a country before its province: choosing one empties the other.
 */
export function trackFilling(candidates: Box[], fill: () => void) {
  // Another page (only in tests), or a fresh start after an undo.
  boxes = undone ? [] : boxes.filter((box) => box.field.isConnected);
  undone = false;

  const before = candidates.map((box) => {
    const known = boxes.find((b) => b.field === box.field);
    const now = box.read();
    return known?.after === now ? known.before : now;
  });
  whileFilling(fill);

  boxes = [
    ...boxes.filter((b) => !candidates.some((c) => c.field === b.field)),
    ...candidates.map((box, i) => ({
      ...box,
      before: before[i] ?? "",
      after: box.read(),
    })),
  ];
  document.addEventListener("input", dropEdited);
  document.addEventListener("change", dropEdited);
  render();
}

function whileFilling(fill: () => void) {
  filling = true;
  try {
    fill();
  } finally {
    filling = false;
  }
}

const isChanged = (box: FilledBox) => box.before !== box.after;

/** The address a box is part of (e.g. "worker"), or its own name. */
const groupOf = ({ field }: Box) =>
  /^dataElements\((\w*?)(Street|City|CountryCode|Province|PostalCode)\)$/i.exec(
    field.name
  )?.[1] ?? field.name;

/** What the user edits is theirs: the whole address, if it is part of one. */
function dropEdited() {
  if (filling) return;
  const edited = new Set(
    boxes
      .filter((box) => box.read() !== (undone ? box.before : box.after))
      .map(groupOf)
  );
  if (edited.size === 0) return;
  render(boxes.filter((box) => !edited.has(groupOf(box))));
}

function toggle() {
  undone = !undone;
  whileFilling(() =>
    boxes.forEach((box) => box.write(undone ? box.before : box.after))
  );
  render();
}

function render(kept = boxes) {
  boxes.forEach(({ field }) => field.classList.remove(FILLED_CLASS));
  boxes = kept;
  const changed = boxes.filter(isChanged);
  if (!undone)
    changed.forEach(({ field }) => field.classList.add(FILLED_CLASS));

  const existing = document.getElementById(BAR_ID);
  if (changed.length === 0) return existing?.remove();
  const bar = existing ?? addBar(changed[0]!.field.form);
  if (!bar) return;
  bar.querySelector("span")!.textContent = undone
    ? "WSIB Faster: undone."
    : `WSIB Faster filled ${changed.length} ${changed.length === 1 ? "box" : "boxes"}.`;
  bar.querySelector("button")!.textContent = undone ? "Fill again" : "Undo all";
}

function addBar(form: HTMLFormElement | null) {
  if (!form) return;
  if (!document.getElementById(STYLE_ID))
    document.head.append(
      Object.assign(document.createElement("style"), {
        id: STYLE_ID,
        // Lighter shades of the portal's green bar (#66cc00).
        textContent: `
          .${FILLED_CLASS}:not([type="radio"]) {
            background-color: #e8f7d9 !important;
            box-shadow: inset 3px 0 0 #66cc00 !important;
            padding-left: 6px !important;
          }
          .${FILLED_CLASS}[type="radio"]:checked {
            box-shadow: 0 0 0 3px #b9e394 !important;
            border-radius: 50%;
          }`,
      })
    );

  const bar = Object.assign(document.createElement("div"), {
    id: BAR_ID,
    className: "defaulttext",
    role: "status",
    style: [
      "margin: 4px 0 8px",
      "padding: 6px 8px",
      "background: #e8f7d9",
      "border: 1px solid #b9e394",
      "border-left: 4px solid #66cc00",
      "border-radius: 4px",
    ].join(";"),
  });
  const button = Object.assign(document.createElement("button"), {
    type: "button",
    className: "button button_hover",
    style: "width: auto; margin-left: 8px;",
  });
  button.addEventListener("click", toggle);
  bar.append(document.createElement("span"), button);

  const picker = document.getElementById("wsib-faster-profile-picker");
  if (picker) picker.after(bar);
  else form.prepend(bar);
  return bar;
}
