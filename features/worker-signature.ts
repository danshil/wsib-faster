import { defineFeature } from "./define";
import autoFill from "@/utils/autoFill";
import toCapitalize from "@/utils/toCapitalize";

export function capitalizeName() {
  const lastName = document
    .querySelector(
      "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(2) > td:nth-child(6)"
    )
    ?.textContent?.trim();

  const firstName = document
    .querySelector(
      "#body > div:nth-child(5) > table > tbody > tr > td:nth-child(2) > table > tbody > tr:nth-child(3) > td:nth-child(6)"
    )
    ?.textContent?.trim();

  if (firstName && lastName) {
    return `${toCapitalize(firstName)} ${toCapitalize(lastName)}`;
  }
  return "";
}

export default defineFeature({
  id: "autoSign",
  label: "Auto-fill the worker's signature from the worker's name",
  // Development builds only, as before (see entrypoints/signature.content.ts history).
  defaultEnabled: true,
  appliesTo: () => import.meta.env.DEV,
  run() {
    autoFill("dataElements(workerSigned)", capitalizeName(), {
      overwrite: false,
    });
  },
});
