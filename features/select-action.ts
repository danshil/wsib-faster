import { defineFeature } from "./define";

export function selectUserAction() {
  const userAction = document.querySelector<HTMLSelectElement>("#userAction");
  if (userAction && !userAction.disabled && !userAction.value) {
    userAction.value = "create";
    userAction.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

export function selectServiceLocation() {
  const workLocation = document.querySelector(
    'select[name="GET_WORK_LOCATION"]'
  );
  if (
    workLocation &&
    !workLocation.disabled &&
    (!workLocation.value || workLocation.value === "0")
  ) {
    const workLocationValue = import.meta.env.WXT_WORK_LOCATION;
    const hasWorkLocation = workLocation.querySelector(
      `option[value="${workLocationValue}"]`
    );
    if (hasWorkLocation) {
      workLocation.value = workLocationValue;
      workLocation.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
}

export default defineFeature({
  id: "selectAction",
  label:
    "Automatically choose 'Create a new Form' (the most common action), and select the service location",
  defaultEnabled: true,
  run() {
    selectUserAction();
    selectServiceLocation();
  },
});
