import { defineFeature } from "./define";
import { defaultFieldValues } from "@/portal/fields";
import autoFill from "@/utils/autoFill";

export default defineFeature({
  id: "autoFillValues",
  label: "Fill in common defaults",
  description:
    "Claim number, form type, Canada and Ontario, when those fields are empty.",
  group: "fill",
  defaultEnabled: true,
  editsForm: true,
  run() {
    defaultFieldValues.forEach(([name, value]) =>
      autoFill(name, value, { overwrite: false })
    );
  },
});
