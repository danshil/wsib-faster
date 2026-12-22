# Show what WSIB Faster filled, with undo (design)

Date: 2026-12-22. The owner chose the look from two mock-ups. A small change.

## Why

WSIB Faster fills boxes by itself. The clinician should see at a glance which
ones, and be able to back out.

## What it does

- Boxes filled automatically, or by choosing a profile, turn light green (a
  lighter shade of the portal's bar, `#66cc00`) with an edge in the bar's
  green, so it does not depend on colour alone. Pink stays for errors.
- A bar above the form says "WSIB Faster filled 9 boxes." with "Undo all".
  Undo puts back what was there before WSIB Faster; the button then becomes
  "Fill again".
- It covers provider and location details, the common defaults, and the
  automatic Yes to "discussed return to work". Not what the clinician does
  with a button or menu: Sign, dates, saved medications.
- A box that already held the value is not marked or counted.
- Editing a box removes its mark, and undo leaves it alone. Editing one part of
  an address does this for the whole address: parts of two never mix.
- The marks last until the page reloads (another page, or Save). They are kept
  in memory only, never stored.

## Constraint: the country empties the province

Choosing a country runs the portal's `triggerProvinceChange`. So every value is
read before the first box changes, and undo sets the country first.

## Approaches

- **Chosen: one bar with "Undo all".**
- An undo arrow in each box: the owner found it ugly. After the box, it also
  wrapped to its own line and moved the form.
- Marking boxes that differ from the profile on a later visit (the December
  plan): left out. It would flag every deliberate change, and Form 8 already
  warns when the provider does not match.

## Known limit

A box left blank after "Undo all" is filled again when the page is next opened:
to WSIB Faster it looks like a new form. The green shows it.
