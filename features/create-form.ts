import { storage } from "wxt/utils/storage";
import { defineFeature } from "./define";

/**
 * Stores a value in session storage when the user selects the "create" option.
 */
export async function storeTheCreateOrEditView() {
  // The portal renamed PROFILE_ACTION to #userAction ("What would you like to
  // do?"); keep the old selector in case an older page still uses it.
  const profileSelect = document.querySelector<HTMLSelectElement>(
    'select#userAction, select[name="PROFILE_ACTION"]'
  );

  if (profileSelect) {
    profileSelect.addEventListener("change", async () => {
      if (profileSelect.value === "create") {
        try {
          await storage.setItem("session:createNewTelusForm", true);
        } catch (error) {
          console.log("Error setting session storage:", error);
        }
      }
    });
  }
}

/**
 * Clicks the "Create View" button if the session storage item is set.
 */
export async function selectTheCreateButton() {
  const createViewButtonElement = document.querySelector(
    'input[name="createViewButton"][type="button"]'
  );
  if (createViewButtonElement) {
    try {
      const createNew = await storage.getItem<boolean>(
        "session:createNewTelusForm"
      );

      if (createNew) {
        createViewButtonElement.click();
        await storage.removeItem("session:createNewTelusForm");
      }
    } catch (error) {
      console.log("Error in selectTheCreateOrEditView:", error);
    }
  }
}

export default defineFeature({
  id: "fixCreateForm",
  label: "Open new forms directly",
  description: "Skips the search step after you choose “Create a new form”.",
  group: "reach",
  defaultEnabled: true,
  async run() {
    await storeTheCreateOrEditView();
    await selectTheCreateButton();
  },
});
