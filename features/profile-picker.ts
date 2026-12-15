import { defineFeature } from "./define";
import { byDataElement } from "@/portal/fields";
import { loadActiveProfiles, watchProfiles } from "@/shared/active-profiles";
import { storageConfig } from "@/shared/storage";

const PICKER_ID = "wsib-faster-profile-picker";

/** Pages with provider details: Form 8 and FAF "Health Professional". */
function hasProviderFields() {
  return document.querySelector(byDataElement("invoiceNum")) !== null;
}

function labelledSelect(label: string) {
  const wrapper = Object.assign(document.createElement("label"), {
    className: "defaulttext_bold",
    style: "display: inline-flex; align-items: center; gap: 4px;",
  });
  // No `name`: the portal must never submit these with the form.
  const select = Object.assign(document.createElement("select"), {
    className: "defaulttext",
    style: "min-width: 12em;",
  });
  wrapper.append(`${label}:`, select);
  return { wrapper, select };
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
  selected: string | undefined
) {
  const placeholder = option("", "Choose…");
  placeholder.disabled = true;
  select.replaceChildren(
    ...(selected ? [] : [placeholder]),
    ...names.map((name) => option(name, name))
  );
  select.value = selected ?? "";
}

/**
 * Adds Provider and Location drop-downs above the form, so a profile can be
 * chosen without opening the side panel. Choosing one stores it exactly as
 * the side panel does, so the form re-fills and the side panel follows.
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
  const provider = labelledSelect("Provider");
  const location = labelledSelect("Location");
  bar.append(title, provider.wrapper, location.wrapper);

  provider.select.addEventListener("change", () =>
    storageConfig.lastProviderName.setValue(provider.select.value)
  );
  location.select.addEventListener("change", () =>
    storageConfig.lastLocationName.setValue(location.select.value)
  );

  async function render() {
    const active = await loadActiveProfiles();
    // Nothing to choose from: stay out of the way.
    bar.hidden = !active.providers.length && !active.locations.length;
    setOptions(
      provider.select,
      active.providers.map((p) => p.profileName),
      active.provider?.profileName
    );
    setOptions(
      location.select,
      active.locations.map((l) => l.profileName),
      active.location?.profileName
    );
  }

  await render();
  form.prepend(bar);
  watchProfiles(render);
}

export default defineFeature({
  id: "profilePicker",
  label: "Choose profiles on the form page",
  description:
    "Adds provider and location menus above the Health Professional page.",
  group: "fill",
  defaultEnabled: true,
  run: addProfilePicker,
});
