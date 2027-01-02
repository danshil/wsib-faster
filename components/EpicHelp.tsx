import { useState, type ReactNode } from "react";
import { epicExample, epicSmartPhrase } from "@/shared/epic-block";
import { SettingsSection } from "./SettingsPanel";
import { Button } from "./ui/button";

const steps = "list-decimal space-y-2 pl-5";
const block =
  "bg-card overflow-x-auto rounded-md border px-4 py-3 font-mono text-sm";

/** A name as it appears on screen in Epic or on the form. */
const Name = ({ children }: { children: ReactNode }) => (
  <strong className="font-medium">{children}</strong>
);

function CopySmartPhrase() {
  const [result, setResult] = useState<"copied" | "failed">();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(epicSmartPhrase);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  };
  return (
    <div className="grid justify-items-start gap-2">
      <pre className={`${block} w-full`}>{epicSmartPhrase}</pre>
      <Button type="button" onClick={copy}>
        {result === "copied" ? "Copied" : "Copy this text"}
      </Button>
      <p role="status" className="text-sm empty:hidden">
        {result === "failed" &&
          "Chrome did not allow copying. Select the text and copy it yourself."}
      </p>
    </div>
  );
}

/** How to get a patient's details from Epic into the "Paste from Epic" box. */
export default function EpicHelp() {
  return (
    <>
      <p>
        An Epic SmartPhrase lists the patient&apos;s details. You copy that list
        and paste it into the <Name>Paste from Epic</Name> box beside page 1 of
        Form 8 or the FAF, and the form fills itself in.
      </p>

      <SettingsSection title="Set up once in Epic">
        <ol className={steps}>
          <li>
            Go to <Name>My Tools</Name>, then <Name>My SmartPhrases</Name>, then{" "}
            <Name>New User SmartPhrase</Name>.
          </li>
          <li>
            Copy this text and paste it in as the SmartPhrase&apos;s content:
          </li>
        </ol>
        <CopySmartPhrase />
        <ol className={steps} start={3}>
          <li>
            Name it <Name>WSIB1</Name>, or anything you will remember, and save
            it.
          </li>
        </ol>
        <p className="text-muted-foreground text-sm">
          Keep the words before each colon as they are: they tell WSIB Faster
          which box each line is for. The codes between @ signs are Epic&apos;s.
          If one does not work in your Epic, replace only that code.
        </p>
      </SettingsSection>

      <SettingsSection title="For each patient">
        <ol className={steps}>
          <li>
            In the patient&apos;s chart, open a note, type <Name>.WSIB1</Name>{" "}
            and press Enter. Epic replaces it with the patient&apos;s details,
            like this (a made-up patient):
            <pre className={`${block} mt-2`}>{epicExample}</pre>
          </li>
          <li>Select all the lines and cut them, so they don’t stay there.</li>
          <li>
            On page 1 of Form 8 or the FAF, click the{" "}
            <Name>Paste from Epic</Name> box on the right and paste. In a narrow
            window, click its title first to open it.
          </li>
          <li>
            Check the green boxes against the chart. <Name>Undo all</Name> takes
            everything back.
          </li>
          <li>
            Fill in the rest yourself, such as the employer, the injury and, on
            Form 8, the language.
          </li>
        </ol>
      </SettingsSection>

      <SettingsSection title="If something is not filled in">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            The box names every item it left empty, and why: for example, it was
            blank in Epic, or too long for the form.
          </li>
          <li>
            <Name>Date of birth</Name> must be written day first, as in
            21/12/1955. The form shows it month first, as 12/21/1955.
          </li>
          <li>
            <Name>Sex</Name> is filled in only for male or female, because the
            form has only M and F.
          </li>
          <li>
            <Name>Province</Name> is set to Ontario. The box tells you if the
            postal code is from elsewhere.
          </li>
          <li>
            If you see codes such as @FNAME@, you copied the SmartPhrase itself.
            Use it in a patient&apos;s chart first, then copy the result.
          </li>
        </ul>
      </SettingsSection>

      <SettingsSection title="Privacy">
        <p>
          WSIB Faster never stores or sends what you paste. It goes straight
          into the form and is forgotten when the page changes. Your clipboard
          still holds it until you copy something else, and the portal keeps
          what is on the form, as if you had typed it.
        </p>
      </SettingsSection>
    </>
  );
}
