import { defineFeature } from "./define";
import {
  dateFieldIds,
  futureDateFieldIds,
  placeholderOnlyDateFieldIds,
} from "@/portal/fields";

const shortcutStyle =
  "margin-left: 2px; height: 20px; transform: translateY(-1px);";

function formatDate(date: Date) {
  return date.toLocaleDateString("en-us", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function fromToday(days: number) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
}

export function setDate(field: HTMLInputElement, date: string) {
  field.value = date;
  // The portal reacts to typing (keyup) in some places and to change in
  // others; send both so it treats the value as if the user typed it.
  field.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

function dateButton(
  field: HTMLInputElement,
  label: string,
  daysFromToday: number
) {
  const button = Object.assign(document.createElement("button"), {
    textContent: label,
    type: "button",
    tabIndex: field.tabIndex,
    className: "button button_hover", // the portal's own button classes
    style: shortcutStyle,
  });
  button.addEventListener("click", () =>
    setDate(field, formatDate(fromToday(daysFromToday)))
  );
  return button;
}

/** Which way a date box looks when no year is typed. */
type Direction = "past" | "future" | "birth";

function directionOf(id: string): Direction {
  if (placeholderOnlyDateFieldIds.includes(id)) return "birth";
  return futureDateFieldIds.includes(id) ? "future" : "past";
}

/** The date, or undefined if there is no such day (e.g. February 30). */
function realDate(year: number, month: number, day: number) {
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : undefined;
}

/**
 * The full date for a short one the portal's calendar would get wrong
 * (`+7`, `6/3`, `6/3/26`, `06032026`), or undefined to leave it to the portal.
 */
export function completeDate(
  typed: string,
  direction: Direction
): string | undefined {
  const text = typed.trim();

  const digits = /^(\d\d)(\d\d)([12]\d{3})$/.exec(text);
  if (digits) {
    const date = realDate(
      Number(digits[3]),
      Number(digits[1]),
      Number(digits[2])
    );
    return date && formatDate(date);
  }
  if (direction === "birth") return;

  if (/^[+-]\d{1,3}$/.test(text)) return formatDate(fromToday(Number(text)));

  const short = /^(\d{1,2})[/-](\d{1,2})(?:[/-](\d\d))?$/.exec(text);
  if (!short) return;
  const [month, day] = [Number(short[1]), Number(short[2])];
  if (short[3]) {
    const date = realDate(2000 + Number(short[3]), month, day);
    return date && formatDate(date);
  }

  // No year: the nearest such day in the box's direction. February 29 can be
  // up to eight years away.
  const today = fromToday(0);
  const step = direction === "future" ? 1 : -1;
  for (let years = 0; years <= 8; years++) {
    const date = realDate(today.getFullYear() + step * years, month, day);
    if (date && (date.getTime() - today.getTime()) * step >= 0)
      return formatDate(date);
  }
}

function dateBox(target: EventTarget | null) {
  return target instanceof HTMLInputElement &&
    dateFieldIds.includes(target.id) &&
    !target.disabled &&
    !target.readOnly
    ? target
    : undefined;
}

function complete(field: HTMLInputElement) {
  const date = completeDate(field.value, directionOf(field.id));
  if (date) setDate(field, date);
}

function onKeyDown(event: KeyboardEvent) {
  const field = dateBox(event.target);
  if (!field) return;
  if (event.key === "Tab" || event.key === "Enter") return complete(field);

  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const days = { t: 0, y: -1 }[event.key.toLowerCase()];
  const replacesAll =
    field.selectionStart === 0 && field.selectionEnd === field.value.length;
  if (days === undefined || !replacesAll || directionOf(field.id) === "birth")
    return;
  event.preventDefault();
  setDate(field, formatDate(fromToday(days)));
  field.select(); // so the next key replaces it
}

function onPointerDown(event: PointerEvent) {
  const field = dateBox(document.activeElement);
  const target = event.target as Element | null;
  if (!field || target === field || target?.closest?.(".datepicker")) return;
  complete(field);
}

/**
 * Adds an MM/DD/YYYY placeholder to a date field, plus a TODAY button and
 * either TOMORROW (forward-looking fields) or YESTERDAY.
 */
export function adjustDateField(dateFieldID: string) {
  const field = document.getElementById(dateFieldID) as HTMLInputElement | null;
  if (!field || field.disabled) return;

  field.placeholder = "MM/DD/YYYY";
  if (placeholderOnlyDateFieldIds.includes(dateFieldID)) return;

  const second = futureDateFieldIds.includes(dateFieldID)
    ? dateButton(field, "TOMORROW", 1)
    : dateButton(field, "YESTERDAY", -1);

  field.insertAdjacentElement("afterend", second);
  field.insertAdjacentElement("afterend", dateButton(field, "TODAY", 0));
}

export default defineFeature({
  id: "dateSelection",
  label: "Date shortcuts",
  description:
    "Adds TODAY and YESTERDAY (or TOMORROW) buttons beside date fields. You can also type t (today), y (yesterday), +7, 6/3 or 06032026.",
  group: "fill",
  defaultEnabled: true,
  editsForm: true,
  run() {
    dateFieldIds.forEach(adjustDateField);
    // Capture: the portal's calendar rewrites the box on these same events as
    // it closes (6/3 becomes today), so the date must be complete before that.
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("pointerdown", onPointerDown, true);
  },
});
