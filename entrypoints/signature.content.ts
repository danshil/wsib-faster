import "typed-query-selector";
import { capitalizeFirstLetter } from "@/utils/string-utils";
import { autoFill } from "@/utils/scripts";

export default defineContentScript({
  matches: ["https://*.telushealth.com/*"],
  allFrames: true,
  include: import.meta.env.DEV ? ["chrome", "firefox", "safari"] : [],
  main() {
    autoFill("dataElements(workerSigned)", capitalizeName(), false);
  },
});

function capitalizeName() {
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
    return `${capitalizeFirstLetter(firstName)} ${capitalizeFirstLetter(lastName)}`;
  }
  return "";
}
