# Tell the user when the portal changed (design)

Date: 2026-12-22. Approved by the owner in conversation. A small change.

## Why

When WSIB renames a field, the features that use it stop working without a
word, and users can't see the console.

## What it does

- Each form page's title names the form, its version and the page
  (`Form8 V3 CLINICAL`); the search page's is `Search`. `portal/pages.ts` lists
  the fields WSIB Faster uses on each.
- If one is missing, or the form has a newer version, the yellow notice says:
  "WSIB seems to have changed this page, so some features may not work here.
  Check the form before you submit it."
- "Report it" opens a new GitHub issue, already written: the page, the names of
  the missing fields and the extension's version. Never field values, the Form
  ID or the address. Nothing is posted until the user submits it.
- No warning on a page that is not in the list, or for an older version.

## Approaches

- **Chosen: one list of fields per page,** checked in one place.
- Each feature declares its own fields: the same names spread over many files.
- "Copy diagnostic info" (the December plan): dropped, as "Report it" already
  carries the details.

## Not caught

A changed page title, or a field that is still there but works differently.
