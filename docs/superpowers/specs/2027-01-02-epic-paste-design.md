# Paste a patient's details from Epic (design)

Date: 2027-01-02. Agreed with the owner in conversation. A small change.

## Why

Epic already holds the patient's details. The clinician should not retype them
on page 1 (Worker Details) of Form 8 and the FAF.

## The block

An Epic SmartPhrase (the owner suggests the name `WSIB1`) prints one labelled
line per item. These eight are what the owner can get from Epic (made-up
patient):

```
First name: Jane
Last name: Sample
Date of birth: 21/12/1955
Sex: female
Phone: 416-555-0100
Street: 100 Example St, Unit 1
City: Toronto
Postal code: A1A 1A1
```

The date is day first; the form gets `12/21/1955`. Order, capitals and other
lines (such as a `WSIB1` heading) do not matter.

## What it does

- A "Paste from Epic" box sits in the right margin of page 1 and stays there
  while the form scrolls. Where the margin is too narrow, only its title shows;
  clicking it opens the box over the form.
- Pasting fills the form at once. The box never shows or keeps the text, and
  nothing can be typed into it. It then says how many items were filled in and
  names the others, without showing any value.
- Pasted values replace what is on the form. A line that is blank in Epic
  empties its box, so two patients are not mixed. An item with no line at all
  is left alone, and named.
- What does not fit is left empty and named, never guessed or cut: text over
  the box's limit (street: 30 characters on Form 8, 45 on the FAF), `<` or `>`,
  a date that is not a real past day written DD/MM/YYYY, a sex other than male
  or female (the form has only M and F).
- "&" becomes "and", as it does when typed.
- Country and province are not in the block; "Fill in common defaults" sets
  Canada and Ontario. If the form says Ontario and the postal code is from
  another province, the box says so.
- Filled boxes are green, and "Undo all" covers them (`features/filled.ts`).

## Help page

The owner found the Epic part not intuitive, so it has its own page
(`epic-help.html`), opened in a new tab from "How do I set this up?" in the
box, and from the side panel and the settings page. It has the SmartPhrase text
with a Copy button, the steps in Epic (**My Tools**, **My SmartPhrases**, **New
User SmartPhrase**, from the owner), the steps for each patient, and what the
box's messages mean. `shared/epic-block.ts` holds the text, so the page and the
box cannot disagree. Pasting the SmartPhrase itself (`@FNAME@`…) fills in
nothing and says why. A note inside the box would be cramped and cover the
form; a section of the settings page would be hard to find.

`@SEX@`, not `@GENDERID@`: the form asks for the sex.

## Nothing is stored

No cookie, web storage, extension storage, request or log. The values are on
the form and in memory (for "Undo all") until the page reloads. Outside WSIB
Faster's reach: the portal keeps the form when it is saved or the page changes,
and the clipboard keeps the block until something else is copied.

## Approaches

- **Chosen: labelled lines, one box on the page.** A missing line cannot shift
  the others into the wrong boxes.
- Values only, in a fixed order or separated by a symbol: shorter, but one
  missing item or a comma in an address puts values in the wrong boxes.
- A box in the side panel: outside the page, but the text would have to be sent
  between parts of the extension, and the owner asked for it on the page.
