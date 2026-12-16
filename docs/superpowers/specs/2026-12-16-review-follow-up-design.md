# Review follow-up: fixes and decisions (design)

Date: 2026-12-16. Decisions made by the project owner after the December
review; this document records them so the plan (and later sessions) can
argue from them.

## Why

A full review found features that act on the portal form when the clinician
did not ask, and a few places where the extension's assumptions about the
portal were wrong. The owner went through each finding. This round fixes
what was decided and writes the rest down as a roadmap in `docs/REVIEW.md`.

## Decided: do now

1. **Delete "Open new forms directly"** (`fixCreateForm`). WSIB Faster must
   never click the portal's "Create a new Form" button
   (`input[name="createViewButton"]`). "Start a new form by default" stays:
   it picks "Create a new Form" in the "Please select a function" dropdown
   (`select#userAction`) and fires `change`; the portal moving on by itself
   is fine.
2. **Disclaimer:** remember the legal text only when the user clicks
   Accept. Auto-accept only text that was accepted before.
3. **Profiles that break the rules don't fill the form.** A profile that
   fails `ProviderSchema` / `LocationSchema` (e.g. imported from an old
   backup) is never used to fill; the page's profile bar marks it "needs
   fixing". Import keeps one profile per label (the last one in the file).
4. **Profile bar on the form page:** never hidden. When there are no
   providers or no locations, it offers "Add provider" / "Add location",
   which opens the side panel (falls back to the settings page if the side
   panel cannot open). A spike confirmed `sidePanel.open()` works when a
   content-script click messages the background.
5. **One toast container** in the side panel (each toast is rendered twice
   today).
6. **Top copies of the form buttons:** the portal's `disableButtons()` uses
   `getElementById`, which now finds the top copy first, so the bottom
   buttons stay clickable during a save. Copies get prefixed ids, so the
   portal finds its own buttons, and copy their `disabled` state.
   Clicks keep working through the copied inline `onclick`. The copied
   container's id becomes `footerDown` (not `#footerDown`).
7. **"Discussed return to work" stays automatic** (Yes). The FAF radio hides
   its "If no, when" date on `focus`, not `click`, so the extension also
   fires `focus`. Remove the AGENTS.md note that clinical answers are
   deliberately not automatic.
8. **Text limits come from the portal's `check_length` calls:**
   understandingDesc 120, diagnosis 55, treatmentPlanDetails 90 (the
   extension had 121/56/91). Quote the portal's code in
   `docs/portal-scripts.md` (excerpts only, no tokens or personal data).
9. **Keyboard-shortcut titles** say "Control + Option + S" on a Mac and
   "Alt + S" elsewhere.
10. **Run only on the portal:** `providerportal.telushealth.com` and
    `hsmportal.telushealth.com`, not every `*.telushealth.com` site; the
    side panel follows the same list.
11. **Small cleanups:** fix the misplaced doc comment in `shared/storage.ts`;
    move `legalContent` into `storageConfig`; rename the background's `URL`
    constant (it hides the built-in `URL` in files that import it).
12. **Tooling:** CI on Node 26 (matches `@types/node`), pinned in `.nvmrc`;
    ESLint checks test files too.
13. **Rewrite `docs/REVIEW.md`** as the current state plus the to-do list
    for future sessions.

## Decided: later (roadmap in docs/REVIEW.md)

- **Marked auto-fill** (needs its own design doc before building): show
  what WSIB Faster filled (highlight plus a small icon), and handle
  conflicts. On a form's first visit the profile replaces the portal's
  pre-fill (marked, with undo). WSIB Faster remembers the filled Form IDs
  for the browser session only. On later visits it never overwrites:
  a field that differs from the profile is highlighted, with a load icon
  (tooltip explains it) that fills the stored value and then becomes an
  undo icon.
- Tell the user when the portal changed (a feature found none of its fields
  where it should have), with a "copy diagnostic info" button.
- Keyboard speed-ups (e.g. `t` / `y` in date fields; offer "and" for "&").
- Per-page targeting of features. This needs a supervised walkthrough of the
  live portal, with no patient data collected, to list the URLs.
- Review the `tabs` permission (kept for switching to an open portal tab).
- One profile editor shared by the side panel and the settings page (back
  burner).
- Browser tests that load the built extension in Chromium against the saved
  portal pages.

## Not changing

- The version stays `0.0.0` (not public yet).
- "Report an issue" links stay; the repo will be public later.
- Date-shortcut buttons keep their tab stops.
- `toCapitalize` keeps its simple rules.

## Approaches considered

- **Fixing "Open new forms directly" instead of deleting it** (clear the
  flag, scope it per tab): rejected, the owner never wanted the button
  clicked.
- **Hiding the profile bar properly** (fixing the CSS): rejected in favour
  of an "Add" path, so a new user learns the feature exists.
- **Top-button copies that forward clicks to the originals:** not needed,
  since the copied inline `onclick` already calls the same portal function.
  Mirroring `disabled` is the smaller change.
- **Including the portal's full JavaScript files:** rejected; excerpts
  avoid copying TELUS's code wholesale into a repo that will go public.
