import { defineFeature } from "./define";
import {
  byDataElement,
  dataElement,
  patientAddressFields,
} from "@/portal/fields";
import { provinceFromPostalCode } from "@/shared/address";
import autoFill from "@/utils/autoFill";

export function followPostalCode({
  postalCode,
  country,
  province,
}: (typeof patientAddressFields)[number]) {
  const find = <T extends Element>(suffix: string) =>
    document.querySelector<T>(byDataElement(suffix));
  const postalCodeField = find<HTMLInputElement>(postalCode);
  const provinceField = find<HTMLSelectElement>(province);
  if (!postalCodeField || !provinceField) return;

  /** What this feature may replace: nothing, our default, or its own answer. */
  const replaceable = new Set(["", "ON"]);

  postalCodeField.addEventListener("change", () => {
    if (find<HTMLSelectElement>(country)?.value !== "CAN") return;
    const found = provinceFromPostalCode(postalCodeField.value);
    if (!found || !replaceable.has(provinceField.value)) return;
    replaceable.add(found);
    autoFill(dataElement(province), found, { overwrite: true });
  });
}

export default defineFeature({
  id: "provinceFromPostalCode",
  label: "Patient's province from the postal code",
  description:
    "Sets the province when you enter a Canadian postal code. Nothing leaves your browser.",
  group: "fill",
  defaultEnabled: true,
  editsForm: true,
  run() {
    patientAddressFields.forEach(followPostalCode);
  },
});
