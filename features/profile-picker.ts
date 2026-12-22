import { browser } from "wxt/browser";
import { defineFeature } from "./define";
import { byDataElement } from "@/portal/fields";
import { loadActiveProfiles, watchProfiles } from "@/shared/active-profiles";
import {
  announceHere,
  onUseProfile,
  type ProfileKind,
} from "@/shared/profile-choice";
import { storageConfig } from "@/shared/storage";
import {
  form8Provider,
  formHolds,
  locationFieldValues,
  providerFieldValues,
} from "./provider-location";

const PICKER_ID = "wsib-faster-profile-picker";

/** Pages with provider details: Form 8 and FAF "Health Professional". */
function hasProviderFields() {
  return document.querySelector(byDataElement("invoiceNum")) !== null;
}

/**
 * A "Provider: [menu]" control that turns into an "Add provider" button when
 * nothing is saved. The button opens the side panel (see the background's
 * `handleMessage`).
 */
function profileControl(label: string) {
  const wrapper = document.createElement("span");
  const menu = Object.assign(document.createElement("label"), {
    className: "defaulttext_bold",
    style: "display: inline-flex; align-items: center; gap: 4px;",
  });
  // No `name`: the portal must never submit these with the form.
  const select = Object.assign(document.createElement("select"), {
    className: "defaulttext",
    style: "min-width: 12em;",
  });
  menu.append(`${label}:`, select);
  const add = Object.assign(document.createElement("button"), {
    type: "button", // inside the portal's form: never submit it
    className: "button button_hover",
    textContent: `Add ${label.toLowerCase()}`,
    title: "Opens the WSIB Faster side panel, where you can add one.",
  });
  add.addEventListener("click", () => {
    try {
      browser.runtime.sendMessage({ type: "openSidePanel" }).catch(() => {});
    } catch {
      // The extension was reloaded; this page's copy can no longer reach it.
    }
  });
  /** Shows the menu when there is something to choose, else the button. */
  const show = (hasProfiles: boolean) =>
    wrapper.replaceChildren(hasProfiles ? menu : add);
  return { wrapper, select, show };
}

function option(value: string, text: string) {
  return Object.assign(document.createElement("option"), {
    value,
    textContent: text,
  });
}

function setOptions(
  select: HTMLSelectElement,
  names: string[],
  selected: string | undefined,
  needsFixing: Set<string>
) {
  const placeholder = option("", "Choose…");
  placeholder.disabled = true;
  select.replaceChildren(
    ...(selected ? [] : [placeholder]),
    ...names.map((name) => {
      if (!needsFixing.has(name)) return option(name, name);
      // Never used to fill (see loadActiveProfiles); fix it in the side panel.
      const broken = option(name, `${name} (needs fixing)`);
      broken.disabled = true;
      return broken;
    })
  );
  select.value = selected ?? "";
}

/**
 * Adds Provider and Location drop-downs above the form, so a profile can be
 * chosen without opening the side panel. With none saved, it offers to add
 * one instead. Choosing one switches this form to it and stores it exactly
 * as the side panel does, so the side panel follows.
 *
 * The menus show what is on this form. With several forms open, that can
 * differ from the last choice, which they all share.
 */
export async function addProfilePicker() {
  const form = document.querySelector('form[name="formsBaseForm"]');
  if (!form || !hasProviderFields() || document.getElementById(PICKER_ID))
    return;

  const bar = Object.assign(document.createElement("div"), {
    id: PICKER_ID,
    style: [
      "display: flex",
      "flex-wrap: wrap",
      "align-items: center",
      "gap: 6px 16px",
      "margin: 4px 0 8px",
      "padding: 6px 8px",
      "background: #f2eef5",
      "border: 1px solid #d8d8d8",
      "border-left: 4px solid #4b286d",
      "border-radius: 4px",
    ].join(";"),
  });
  const title = Object.assign(document.createElement("span"), {
    className: "defaulttext_bold",
    textContent: "WSIB Faster",
    style: "color: #4b286d;",
  });
  const provider = profileControl("Provider");
  const location = profileControl("Location");
  bar.append(title, provider.wrapper, location.wrapper);

  provider.select.addEventListener("change", async () => {
    await storageConfig.lastProviderName.setValue(provider.select.value);
    announceHere("provider");
  });
  location.select.addEventListener("change", async () => {
    await storageConfig.lastLocationName.setValue(location.select.value);
    announceHere("location");
  });

  /** The labels shown as selected. */
  const shown: Partial<Record<ProfileKind, string>> = {
    provider: (await form8Provider())?.provider,
  };

  /** Keeps the one shown while it exists; else finds the one on the form. */
  function onForm<P extends { profileName: string }>(
    label: string | undefined,
    active: P | undefined,
    saved: P[],
    holds: (profile: P) => boolean
  ) {
    if (saved.some((p) => p.profileName === label)) return label;
    const candidates = active ? [active, ...saved] : saved;
    return candidates.find(holds)?.profileName;
  }

  async function render() {
    const active = await loadActiveProfiles();
    shown.provider = onForm(
      shown.provider,
      active.provider,
      active.providers,
      (p) => formHolds(providerFieldValues(p))
    );
    shown.location = onForm(
      shown.location,
      active.location,
      active.locations,
      (l) => formHolds(locationFieldValues(l))
    );
    provider.show(active.providers.length > 0);
    location.show(active.locations.length > 0);
    setOptions(
      provider.select,
      active.providers.map((p) => p.profileName),
      shown.provider,
      active.needsFixing.providers
    );
    setOptions(
      location.select,
      active.locations.map((l) => l.profileName),
      shown.location,
      active.needsFixing.locations
    );
  }

  await render();
  form.prepend(bar);
  watchProfiles(render);
  onUseProfile(async (kind) => {
    shown[kind] = (await loadActiveProfiles())[kind]?.profileName;
    await render();
  });
}

export default defineFeature({
  id: "profilePicker",
  label: "Choose profiles on the form page",
  description:
    "Adds provider and location menus above the Health Professional page.",
  group: "fill",
  defaultEnabled: true,
  editsForm: true,
  run: addProfilePicker,
});
