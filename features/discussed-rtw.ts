import { defineFeature } from "./define";
import { trackFilling } from "./filled";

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
    const field = answers[0]!;
    // A real click, then a focus event: Form 8's radios have no handler,
    // but the FAF's run toggleBox('whenHide', this.value) on focus, which
    // hides its "If no, when" date. An event rather than .focus(), so the
    // page does not scroll to the question.
    const answerYes = () => {
      field.click();
      field.dispatchEvent(new FocusEvent("focus"));
    };
    // Undone, the "If no, when" date stays hidden, as on a new form.
    const clear = () => {
      field.checked = false;
      field.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const box = {
      field,
      read: () => (field.checked ? yes : ""),
      write: (value: string) => (value ? answerYes() : clear()),
    };
    trackFilling([box], answerYes);
  }
}

export default defineFeature({
  id: "discussedRTW",
  label: "Answer “discussed return to work” with Yes",
  description:
    "On Form 8 and the FAF, when the question has not been answered.",
  group: "fill",
  defaultEnabled: true,
  editsForm: true,
  run: clickDiscussedRTWRadioButtons,
});
