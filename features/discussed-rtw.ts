import { defineFeature } from "./define";

/** The "discussed return to work" question on each form, and its answers. */
const questions = [
  { name: "rtwDiscuss", yes: "rtwDiscuss_yes", no: "rtwDiscuss_no" }, // Form 8
  { name: "rtwDiscussion", yes: "Y", no: "N" }, // FAF, Worker Details page
];

/**
 * Clicks "Yes" for the "discussed return to work" question (Form 8 and FAF)
 * when it has not been answered and the portal allows it.
 */
export function clickDiscussedRTWRadioButtons() {
  for (const { name, yes, no } of questions) {
    const radio = (value: string) =>
      document.querySelector<HTMLInputElement>(
        `input[name="dataElements(${name})"][value="${value}"]`
      );
    const answers = [radio(yes), radio(no)];
    if (answers.some((r) => !r || r.checked || r.disabled)) continue;
    // A real click, so the portal's own handler (which hides the "If no"
    // date) runs as if the user had clicked.
    answers[0]!.click();
  }
}

export default defineFeature({
  id: "discussedRTW",
  label: "Answer “discussed return to work” with Yes",
  description:
    "On Form 8 and the FAF, when the question has not been answered.",
  group: "fill",
  defaultEnabled: true,
  run: clickDiscussedRTWRadioButtons,
});
