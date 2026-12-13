import { defineFeature } from "./define";
import { defaultFieldValues } from "@/portal/fields";
import autoFill from "@/utils/autoFill";

export default defineFeature({
  id: "autoFillValues",
  label:
    "Auto-fill sensible default values for claim number, form type, country and province",
  defaultEnabled: true,
  run() {
    defaultFieldValues.forEach(([name, value]) =>
      autoFill(name, value, { overwrite: false })
    );
  },
});
