/**
 * The block of patient details pasted from Epic: one labelled line per item.
 * The paste box reads it (features/epic-paste.ts) and the help page shows how
 * to make it (components/EpicHelp.tsx). `example` is a made-up patient.
 */
export const epicLines = [
  {
    item: "firstName",
    label: "First name",
    smartLink: "@FNAME@",
    example: "Jane",
  },
  {
    item: "lastName",
    label: "Last name",
    smartLink: "@LNAME@",
    example: "Sample",
  },
  {
    item: "dateOfBirth",
    label: "Date of birth",
    smartLink: "@BDAY@",
    example: "21/12/1955",
  },
  { item: "sex", label: "Sex", smartLink: "@SEX@", example: "female" },
  {
    item: "phone",
    label: "Phone",
    smartLink: "@PHONE@",
    example: "416-555-0100",
  },
  {
    item: "street",
    label: "Street",
    smartLink: "@STREET@",
    example: "100 Example St, Unit 1",
  },
  { item: "city", label: "City", smartLink: "@PATCITY@", example: "Toronto" },
  {
    item: "postalCode",
    label: "Postal code",
    smartLink: "@PATPOSTAL@",
    example: "A1A 1A1",
  },
] as const;

export type EpicItem = (typeof epicLines)[number]["item"];

const block = (part: "smartLink" | "example") =>
  epicLines.map((line) => `${line.label}: ${line[part]}`).join("\n");

/** What goes in the Epic SmartPhrase. */
export const epicSmartPhrase = block("smartLink");

/** What Epic makes of it, for a made-up patient. */
export const epicExample = block("example");
