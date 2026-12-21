import { browser } from "wxt/browser";
import { defineFeature } from "./define";
import {
  byDataElement,
  dataElement,
  employerAddressFields as fields,
} from "@/portal/fields";
import type {
  Address,
  AddressRequest,
  AddressResult,
  AddressSuggestion,
} from "@/shared/address";
import autoFill from "@/utils/autoFill";

const ID = "wsib-faster-employer-address";
const MIN_CHARACTERS = 3;
const PAUSE_MS = 300;

const problems = {
  noKey:
    "Address suggestions need an API key: add one in WSIB Faster's settings.",
  denied:
    "Google refused the API key for address suggestions: check it in WSIB Faster's settings.",
  unavailable:
    "Address suggestions are not available right now. Please type the address.",
};

/** The text boxes a choice fills, as the user knows them. */
const boxes: [key: "street" | "city" | "postalCode", label: string][] = [
  ["street", "street address"],
  ["city", "city"],
  ["postalCode", "postal code"],
];

async function ask<T>(request: AddressRequest): Promise<AddressResult<T>> {
  try {
    const result = await browser.runtime.sendMessage(request);
    if (result) return result;
  } catch {
    // E.g. the extension was updated while the page was open.
  }
  return { ok: false, reason: "unavailable" };
}

const find = (suffix: string) =>
  document.querySelector<HTMLInputElement>(byDataElement(suffix));

/** Replaces the whole address, so nothing of an earlier one stays behind. */
function fillAddress(address: Address) {
  autoFill(dataElement(fields.country), "CAN", { overwrite: true });
  for (const key of ["street", "city", "province", "postalCode"] as const) {
    autoFill(dataElement(fields[key]), address[key], { overwrite: true });
    // For the features that check text as it is typed.
    find(fields[key])?.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

/** Names the boxes that hold more than the portal takes. */
function tooLong() {
  return boxes.flatMap(([key, label]) => {
    const box = find(fields[key]);
    if (!box || box.maxLength <= 0 || box.value.length <= box.maxLength)
      return [];
    return `The ${label} is ${box.value.length} characters; the portal takes ${box.maxLength}. Please shorten it.`;
  });
}

/**
 * Suggests addresses under the FAF's employer address box. Only what is typed
 * in that box is sent (by the background, to Google); no other field is read.
 */
export function addEmployerSuggestions() {
  const street = find(fields.street);
  if (!street || street.disabled || document.getElementById(ID)) return;

  // No `name` on anything here: the portal must never submit it.
  const box = Object.assign(document.createElement("div"), {
    id: ID,
    className: "defaulttext",
    style: "position: relative;",
  });
  const list = Object.assign(document.createElement("div"), {
    id: `${ID}-list`,
    role: "listbox",
    ariaLabel: "Address suggestions",
    hidden: true,
    style:
      "position: absolute; top: 0; left: 0; z-index: 1000; min-width: 28em; background: #fff; color: #000; border: 1px solid #666; box-shadow: 0 2px 6px rgb(0 0 0 / 30%);",
  });
  const status = Object.assign(document.createElement("div"), {
    role: "status",
    style: "color: #b30000;",
  });
  box.append(list, status);
  street.after(box);

  street.autocomplete = "off";
  street.setAttribute("role", "combobox");
  street.setAttribute("aria-autocomplete", "list");
  street.setAttribute("aria-controls", list.id);

  let session = crypto.randomUUID();
  let suggestions: AddressSuggestion[] = [];
  let active = -1;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Goes up with each edit or choice, so late answers can be dropped. */
  let turn = 0;
  let filling = false;
  let stopped = false;

  function show(next: AddressSuggestion[]) {
    suggestions = next;
    list.replaceChildren(
      ...next.map(({ main, secondary }, i) => {
        const option = Object.assign(document.createElement("div"), {
          id: `${ID}-${i}`,
          role: "option",
          style: "padding: 4px 8px; cursor: pointer;",
        });
        const name = document.createElement("b");
        name.textContent = main;
        option.append(name, ` ${secondary}`);
        option.addEventListener("mouseenter", () => highlight(i));
        option.addEventListener("click", () => void choose(i));
        return option;
      })
    );
    if (next.length) {
      // Google asks for this wherever its suggestions are shown.
      list.append(
        Object.assign(document.createElement("div"), {
          className: "smalltext",
          textContent: "Google Maps",
          style: "padding: 2px 8px; text-align: right; color: #5e5e5e;",
        })
      );
    }
    list.hidden = !next.length;
    street!.setAttribute("aria-expanded", String(!list.hidden));
    highlight(-1);
  }

  function highlight(index: number) {
    active = index;
    suggestions.forEach((_, i) => {
      const option = list.children[i] as HTMLElement;
      option.ariaSelected = String(i === index);
      option.style.background = i === index ? "#e5dff0" : "";
    });
    if (index < 0) street!.removeAttribute("aria-activedescendant");
    else street!.setAttribute("aria-activedescendant", `${ID}-${index}`);
  }

  /** Closes the list and drops any answer still on its way. */
  function close() {
    clearTimeout(timer);
    turn++;
    show([]);
  }

  function report(reason: keyof typeof problems) {
    status.textContent = problems[reason];
    // Asking again cannot help until the settings change.
    if (reason !== "unavailable") stopped = true;
  }

  async function suggest(input: string) {
    const mine = turn;
    const result = await ask<AddressSuggestion[]>({
      type: "suggestAddresses",
      input,
      session,
    });
    if (mine !== turn || document.activeElement !== street) return;
    if (result.ok) show(result.value);
    else report(result.reason);
  }

  async function choose(index: number) {
    const chosen = suggestions[index];
    if (!chosen) return;
    close();
    const mine = turn;
    const request = ask<Address>({
      type: "addressDetails",
      placeId: chosen.placeId,
      session,
    });
    // Google bills a session up to the choice; the next edit starts another.
    session = crypto.randomUUID();
    const result = await request;
    if (mine !== turn) return;
    if (!result.ok) return report(result.reason);

    filling = true;
    fillAddress(result.value);
    filling = false;

    const missing = boxes
      .filter(([key]) => !result.value[key])
      .map(([, label]) => label);
    status.textContent = [
      ...(missing.length
        ? [`Google has no ${missing.join(" or ")} here. Please add it.`]
        : []),
      ...tooLong(),
    ].join(" ");
  }

  street.addEventListener("input", () => {
    if (filling) return;
    close();
    if (stopped) return;
    status.textContent = tooLong().join(" ");
    const input = street.value.trim();
    if (input.length < MIN_CHARACTERS) return;
    timer = setTimeout(() => void suggest(input), PAUSE_MS);
  });

  for (const key of ["city", "postalCode"] as const) {
    find(fields[key])?.addEventListener("input", () => {
      if (!filling && !stopped) status.textContent = tooLong().join(" ");
    });
  }

  street.addEventListener("keydown", (event) => {
    if (list.hidden) return;
    const last = suggestions.length - 1;
    if (event.key === "ArrowDown") highlight(active >= last ? 0 : active + 1);
    else if (event.key === "ArrowUp")
      highlight(active <= 0 ? last : active - 1);
    else if (event.key === "Escape") close();
    else if (event.key === "Enter" && active >= 0) void choose(active);
    else return;
    event.preventDefault();
  });

  // Keep the focus in the box, so a click is not a blur first.
  list.addEventListener("mousedown", (event) => event.preventDefault());
  // Leaving the box closes the list, but does not cancel a choice being filled.
  street.addEventListener("blur", () => {
    clearTimeout(timer);
    if (!list.hidden) close();
  });

  show([]);
}

export default defineFeature({
  id: "employerAddress",
  label: "Employer address suggestions",
  description:
    "Suggests addresses as you type the employer's address on the FAF. Sends that text to Google; needs an API key (below).",
  group: "fill",
  defaultEnabled: false,
  editsForm: true,
  run: addEmployerSuggestions,
});
