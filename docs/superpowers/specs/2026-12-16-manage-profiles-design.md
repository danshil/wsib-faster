# Managing providers and locations on the settings page: design

## Intent

The owner likes managing saved medications as a list on the settings page
and wants the same for providers and locations: one standard way to see,
edit and tidy everything they have typed in. The side panel shows one
profile at a time through a drop-down, which makes tidying slow.

## Decided with the owner

- The settings page gets **Providers** and **Locations** sections, laid out
  like "Saved medications".
- The side panel stays exactly as it is (quick edits mid-form). Both save
  to the same storage, so they stay in step.

## Goals

- Order: Features, Providers, Locations, Saved medications, Profiles and
  backups, About.
- Each profile is a row: profile label, a "Default" tag on the default, a
  "Needs fixing" tag when it fails the side panel's rules (e.g. after a
  restore), and a summary line ("Dr Example · Physician";
  "100 King St W, Toronto ON").
- Row actions: Edit, Make default (not on the default), Delete with Undo.
- Edit opens the side panel's own fields in the row (same rules, same
  messages), with Save and Cancel. "Add provider" / "Add location" opens an
  empty editor at the end of the list.
- Empty lists say "No providers yet." / "No locations yet.".
- One shared list component serves all three sections; saved medications
  move onto it and gain "Add medication".

## Non-goals

- Changing the side panel.
- Reordering, bulk actions, search.

## Anti-goals

- Two rules for one field: the settings editor must use the side panel's
  fields and schemas, not copies.
- Two profiles with the same label; more than one default per kind.

## Approaches

1. **Shared list component, reusing the side panel's fields (chosen).**
   One list design for every kind of data; editing obeys exactly the side
   panel's rules.
2. Embed the side panel's profile manager on the settings page. Cheap, but
   it is still one profile at a time: not the list the owner asked for.
3. A bespoke section per kind. Works, but drifts apart over time: the
   opposite of "a standard way".

## Left to the builder

- Shared list logic (save with label check and single default, make
  default, delete, undo) as pure functions, tested; the side panel may use
  them too, without changing its behaviour.
- Exact summary text for unusual data (e.g. a US location, "Other"
  designation).
