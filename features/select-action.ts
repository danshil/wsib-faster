import { defineFeature } from "./define";
import { storageConfig } from "@/shared/storage";

export function selectUserAction() {
  const userAction = document.querySelector<HTMLSelectElement>("#userAction");
  if (userAction && !userAction.disabled && !userAction.value) {
    userAction.value = "create";
    userAction.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

/**
 * Remembers the service location the user last chose and chooses it again
 * next time, if the portal still offers it.
 */
export async function selectServiceLocation() {
  const workLocation = document.querySelector<HTMLSelectElement>(
    'select[name="GET_WORK_LOCATION"]'
  );
  if (!workLocation || workLocation.disabled) return;

  const saved = await storageConfig.lastWorkLocation.getValue();
  const offered = [...workLocation.options].some((o) => o.value === saved);
  if (saved && offered && workLocation.value !== saved) {
    workLocation.value = saved;
    workLocation.dispatchEvent(new Event("change", { bubbles: true }));
  }

  workLocation.addEventListener("change", () => {
    if (workLocation.value && workLocation.value !== "0") {
      storageConfig.lastWorkLocation.setValue(workLocation.value);
    }
  });
}

export default defineFeature({
  id: "selectAction",
  label: "Start a new form by default",
  description:
    "Chooses “Create a new form” and the service location you used last time.",
  group: "reach",
  defaultEnabled: true,
  async run() {
    selectUserAction();
    await selectServiceLocation();
  },
});
