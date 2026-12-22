# WSIB Faster: state of the project and to-do list

Last updated 2026-12-21. This page is for whoever works on the project next,
person or AI. Read it with `AGENTS.md` (rules and layout) and
`docs/portal-scripts.md` (the portal code the extension works around).

## Current state

WSIB Faster is a Chrome (MV3) extension built with WXT, React and
TypeScript. One content script runs the features in `features/` in every
frame of the portal's two hosts: `providerportal.telushealth.com` (the outer
single-page app) and `hsmportal.telushealth.com` (the Struts forms in the
iframe `#external-app-iFrame`). The side panel and the settings page edit
provider and location profiles, kept in `chrome.storage`.

How it was checked on 2026-12-22, except where a line says otherwise:

- `npm run check` (Prettier, ESLint, `tsc`) passes. ESLint now covers the
  tests too.
- `npx vitest run`: 281 tests in 13 files pass. Most run the features against
  the anonymized portal pages in `test/fixtures/portal/`.
- `npm run build` passes. The build is about 840 kB: the content script is
  125 kB (it bundles Zod, see item 8). The side panel and settings
  page share a 545 kB `vendor` chunk (React, Radix, Zod) and a 43 kB
  `shared-ui` chunk; the background loads only the 13 kB `browser-api`
  chunk. `wxt.config.ts` names these chunks and sets the size warning to
  700 kB (Vite's 500 kB default is meant for websites).
- CI runs the same checks on Node 26 (`.nvmrc`) and passes on `main`.
- On 2026-12-16, in Chromium, with the built extension and saved pages served locally
  (the browser may still have tried to connect to the portal: see item 7): the profile bar's "Add provider"
  button opens the side panel, and saving a profile shows one message.

## What changed in this round

1. **"Open new forms directly" is gone.** It clicked the "Create a new
   Form" button (`createViewButton`) after you chose "Create a new Form" in
   the "Please select a function" menu. The owner never wanted that click.
   "Start a new form by default" stays: it only picks the menu option.
2. **The disclaimer** is remembered only when you click Accept, and is
   accepted automatically only if its text is the same as last time.
   Before, it was remembered the first time it was shown.
3. **Profiles that break the rules never fill the form** (e.g. a
   40-character name from an old backup, where the portal takes 25). The
   profile bar lists them as "(needs fixing)". If the chosen profile needs
   fixing, nothing is filled: never the default instead, which would put
   someone else's details on the form. An imported file that repeats a
   label keeps the last one.
4. **The profile bar is never empty.** With no providers or locations it
   shows "Add provider" / "Add location", which open the side panel (or the
   settings page if Chrome refuses). Before, it tried to hide and showed as
   an empty bar.
5. **The side panel shows each message once** (there were two toast
   containers).
6. **The form buttons copied above the form** now have their own ids
   (`wsib-faster-top-…`) and follow the originals' disabled state. Before,
   they had the portal's ids and came first, so the portal disabled the
   copies, not its own buttons, while it saved.
7. **"Discussed return to work" = Yes** also fires `focus`, so the FAF
   hides its "If no, when" date (its handler runs on focus).
8. **Text limits** are the portal's own: 120 (`understandingDesc`), 55
   (`diagnosis`), 90 (`treatmentPlanDetails`), from its `check_length` calls.
   They were 121, 56 and 91.
9. **Shortcut titles** say "Control + Option + S" on a Mac, "Alt + S"
   elsewhere.
10. **The extension runs only on the portal's two hosts**, not on every
    `telushealth.com` site.
11. Small fixes: the background's `URL` constant is now `PORTAL` (it hid the
    built-in `URL`); the disclaimer's storage item is in `storageConfig`; a
    misplaced comment in `shared/storage.ts` is in the right place.
12. CI uses Node 26 and ESLint checks the tests.
13. **The Submit Confirmation page** (for review only) no longer gets the
    "Select 'Able to' for all" button: it is left out when every ability
    is disabled. Its scrolling review area, which "Taller form area" set to
    75vh, is now sized to the window (at least 200 px, again on resize), so
    CONFIRM SUBMIT stays in view on short screens. There is no fixture of
    this page (the only capture holds a real form's answers); the tests use
    a small hand-written copy.
14. **Read-only pages get no WSIB Faster controls.** Features that fill in
    the form or add controls to it say `editsForm: true`, and `runFeatures`
    (`features/index.ts`) skips them when no field on the page can be edited,
    as on the Submit Confirmation page or a submitted form. That one check
    covers the "Able to" button, the profile bar, the medication menus and
    Save buttons, the date buttons and the character counters. The
    one-field checks that remain (`autoFill`, the Sign and date buttons…)
    are for single fields the portal disables on a page that can be edited.
    The search page's plainly named fields (`claimNumber`, `formType`) count
    too; for a few hours on 2026-12-21 they did not, and its defaults were
    not filled in.
15. **Backups can hold one kind of data**: saved medications and feature
    settings have their own buttons, beside providers and locations. A
    settings backup holds every feature's on/off state, defaults included.
16. **The fixture script's check for personal data** ignores case and reads
    accented letters. Before, a `forbidden` pattern with a capital or an
    accent never matched, so the script could report "OK" with the value
    still in the output.

17. **Editing saved profiles no longer loses changes** (2026-12-22, as decided
    with the owner). `hooks/useFollowSaved.ts` keeps an open editor, in the
    side panel or on the settings page, in step with what is saved elsewhere.
    The last saved value wins, even over typing in the same box, and a toast
    names the box; typing in other boxes stays. Opening another profile (or
    saved medication) asks before discarding typed changes. A profile picked
    in the bar on the WSIB form does not disturb one being edited in the side
    panel, and saving that one does not change the form's choice back.
    Importing a backup merges with what is saved when the user confirms.
    Profiles are still identified by their label, with no permanent ID: a
    rename or deletion elsewhere is shown and announced, and unsaved typing
    in that profile is lost.

Earlier in December: WXT auto-imports were turned off, the content scripts
became one script with a feature per file, field names moved to
`portal/fields.ts`, the side panel took the portal's colours, unused
dependencies went, and tests against saved portal pages, a pre-commit hook
and CI were added. The git history has the details.

## Decisions that stand

Settled with the owner; don't reopen them without asking.

- The version is `0.1.0` since 2026-12-21, when the repository was public.
- "Report an issue" links stay. The repository is public now, and the link
  works (checked 2026-12-21; GitHub ignores the double slash in its path).
- Profiles have no permanent ID; they are identified by their label.
- Saved medications don't use React Hook Form: they have only one editor.
- Date-shortcut buttons keep their tab stops.
- `toCapitalize` keeps its simple rules.
- "Discussed return to work" is answered Yes automatically. Functional
  abilities get a "Select 'Able to' for all" button and the worker's
  signature a "Sign" button: the clinician clicks those.
- WSIB Faster never clicks "Create a new Form" (`createViewButton`) or any
  other navigation button for the user.
- The portal's JavaScript is quoted in excerpts only, in
  `docs/portal-scripts.md`, not copied whole.
- Check the portal's own JavaScript before writing code that depends on how
  a page behaves, whenever it can be had; ask the owner for the page if it
  is not in `docs/portal-scripts.md`. Don't add code for cases that have not
  been shown to happen.
- WXT stays.

Two findings from the review were checked and withdrawn; don't raise them
again without new evidence:

- _Storage watchers are not removed when the extension reloads._ When an
  extension reloads, Chrome cuts off the old content scripts: they stop
  getting storage events, so a leftover watcher does nothing.
- _Content scripts can't read `session:` keys._ The background calls
  `storage.session.setAccessLevel("TRUSTED_AND_UNTRUSTED_CONTEXTS")` on start,
  before any portal page can ask.

## To do first: bugs

These are bugs in what is already there, found by a code review on
2026-12-21. Fix them before starting the later work. (B is
done: see change 17.)

### A. Filling puts wrong details on a form

**Not started: the owner has asked for no fix yet.** Rewritten on 2026-12-21
after replaying each case in Chromium with the built extension and the saved
pages.

`fillFieldsFromStorage` (`features/provider-location.ts`) runs each time a
page with provider fields opens, and again on every change to the saved or
chosen profiles. It writes every value the current profile has over whatever
is there (`overwrite: true`) and skips the blank ones. It does not know
whether the form is new, what the user typed, or which profile filled it.

What goes wrong. "Provider A" is the default, B another provider:

1. **Opening a page overwrites it**, with no profile change. A corrected
   invoice number goes back to the profile's when the page is opened again.
   After Chrome restarts, which forgets the chosen profile, B's form is
   filled with A. (Replayed by putting saved values in the page. The portal
   does show earlier values again: see `docs/portal-scripts.md`, "What is in
   the fields when a page opens".)
2. **Switching mixes two profiles.** A field that is blank in the new profile
   keeps the old value: A's HST number stays on B's form, and one location's
   fax number stays with another's address.
3. **The form can switch to the default.** "Create New" in the side panel or
   deleting the chosen profile fills in A. So does renaming the chosen
   profile, for a moment (`storeProfile` saves the name before the list),
   and A's HST number then stays.
4. **Unrelated changes refill everything.** Editing a location that is not in
   use, or switching only the location, erases a typed invoice number.
5. **Every open tab changes.** The chosen profile is shared, so choosing B in
   one tab also refills the form in another.
6. **Designation "Other" blanks the menu.** Neither form's list has that
   option. On Form 8 (page 4) a designation picked by hand is cleared each
   time the page opens, and the browser then leaves the field out of what
   the form sends. On the FAF, blank plus the "Other" text box is intended,
   but the text stays after switching back to a listed designation.
7. **Form 8 can carry two providers** (from reading the code). The invoice
   and HST numbers are on page 2, the signature and designation on page 4, so
   switching on page 4 leaves page 2 as it was.

Proposed, not yet approved:

- **Possible without the portal's code (2 to 5):** after a page has opened,
  refill only when the user picks a profile for that form. Replace only what
  WSIB Faster filled, clear what the new profile lacks, and keep what the
  user typed. Never move an open form to the default. "Create New" stays
  inside the side panel.
- **When a page opens (1 and 6):** the owner has decided that later visits
  never overwrite (item 1 under "To do later"). The pages sent on 2026-12-22
  show a way to tell, without storing Form IDs: on a new form the portal fills
  in only the name and address.
  - Health Professional pages: if the invoice number, HST number, phone or fax
    already holds something, the page was filled before, so change nothing.
    Otherwise fill it as now, address included.
  - Form 8, page 4: fill only blank fields, and leave the designation alone
    when the profile's is "Other".
  - This keeps working after Chrome restarts. It cannot tell when all four
    boxes were left blank: the address is then filled again.
- **Don't simply make `autoFill` skip a menu that lacks the option**, as this
  item once said. Switching from a Physician to an "Other" provider would
  leave "Physician" selected, which is worse than blank. Clear the menu on a
  switch; leave it alone when a page opens.

Open:

- When the profile in use is edited, whether its new values replace what was
  typed on the form (suggested: no).
- Which form a choice made in the side panel applies to when several are open.
- What to do about 7: warn, or refill page 2 when it is next opened.
- When a location is cleared, whether the field goes blank or back to what
  the portal pre-filled.

Still to see, if the owner can send it: Form 8 page 2 after saving, leaving
and reopening the form with a made-up invoice number. It would confirm that
saved values come back then too.

**First step:** the owner's go-ahead, then a failing test for each case in
`test/autofill.test.ts`. Item 1 needs the same record of what was filled, so
build it to be reused.

### C. The disclaimer is missed when it loads slowly

**Don't edit `features/disclaimer.ts` until the owner has sent the page's own
JavaScript** (asked for on 2026-12-21). The saved fixture shows only the
finished page, with its scripts removed.

- **Bug:** the feature stops looking for the Accept button after one second.
  A later button is neither clicked for known text nor watched, so text
  accepted by hand is not remembered. Reproduced with a made-up delay; how
  long the real page takes is not known.
- **Check in the page's JavaScript**, and handle only what it really does:
  - whether the button can appear more than a second after the page changes;
  - whether the button ever starts disabled (the feature does not notice it
    being enabled);
  - whether the text can appear after the button (the feature then gives up);
  - whether the user can come back to the disclaimer without a page reload
    (when it is the first page loaded, the feature does not watch for that).
- **First step:** ask the owner whether they ever have to click Accept although
  the text has not changed. If not, drop this item.
- **If it does happen**, get the code from Chrome's developer tools (Sources).
  "Webpage, Complete" does not work here: it saves a sign-in page, with a
  token, in place of the script (see `docs/portal-scripts.md`). Don't commit
  the code. Quote the parts that matter, then write a test for each case that
  is real.

## To do later

Each entry says what is decided, what is still open, and the first step.
Items 1 to 3 need a short design document, approved by the owner, before
any code (use `docs/superpowers/specs/`).

### 1. Show what WSIB Faster filled, and handle conflicts

- **Decided:** fields WSIB Faster fills get a highlight in a distinct colour
  and a small icon after the field. On a form's first visit, the profile
  replaces what the portal pre-filled, marked, with an undo icon. WSIB
  Faster remembers which Form IDs it has filled for the browser session
  only (session storage). On later visits it never overwrites: a field that
  differs from the profile is highlighted, with a load icon whose tooltip
  explains it; clicking it fills the stored value and turns it into an undo
  icon that puts the previous value back.
- **Open:** the colours (they must work on the portal's backgrounds and for
  colour-blind users); the icons (the content script has no React or
  lucide, so small inline SVGs); whether Form IDs are still needed, given
  the check in item A; how this
  meets the profile bar's choices. Item A covers today's bugs in
  filling and comes first.
- **First step:** a design document. Read `features/provider-location.ts`,
  `utils/autoFill.ts` and `shared/active-profiles.ts`. Form IDs are
  identifiers: keep them in session storage only, and never log, export or
  commit them.

### 2. Tell the user when the portal changed

- **Decided:** when a feature finds none of its fields on a page where it
  should, say so quietly (in the side panel or the profile bar), with a
  "Copy diagnostic info" button, since users can't see the console.
- **Open:** how a feature declares where it should find its fields (depends
  on item 4); what the diagnostic holds. It must hold no patient data: the
  page's path and number, the feature id, the extension version and the
  missing selectors, never field values or query strings.
- **First step:** a design document, after item 4.

### 3. Faster keyboard entry

- **Decided:** worth doing: e.g. `t` (today) and `y` (yesterday) in date
  fields, and offering to change "&" to "and" instead of only warning.
- **Open:** which keys, without getting in the way of typing a date; whether
  "&" is fixed by a button or as you type.
- **First step:** a design document; tests go in `test/content.test.ts`
  against the saved pages.

### 4. Run each feature only on its pages, and rethink the iframe

- **Decided:** features should declare the pages they work on (URL and page
  number) instead of each one probing every frame. Running inside the
  portal's iframe has caused trouble and may need to change.
- **Open:** the exact URLs for each page, which only a walk through the live
  portal can give.
- **The walkthrough rule:** the owner gives a session browser control of the
  live portal. That session collects no patient information: only URLs
  (paths, no query strings), page titles and element names and ids, never
  field values or screenshots of patient details. Patient details appear on
  one screen. A session that cannot get past it without collecting them
  stops there and tells the owner, and does not carry on.
- **First step:** ask the owner for the walkthrough. Then give features an
  `appliesTo` (see `features/define.ts`) and narrow the content script's
  `matches` (`PORTAL.MATCHES` in `entrypoints/background/config.ts`).

### 5. Review the `tabs` permission

- **Decided:** kept for now. The toolbar button uses it to switch to a
  portal tab that is already open.
- **Open:** whether host access to the two portal hosts is enough for
  `tabs.query({ url })` without `tabs`. If so, `tabs` and its install
  warning ("Read your browsing history") can go.
- **First step:** try it in Chromium with `tabs` removed from
  `wxt.config.ts`.

### 6. One profile editor (back burner)

- **Decided:** later. The side panel and the settings page both edit
  profiles, in different ways. They stay in step since
  change 17, so this would only simplify the code.
- **Open:** which editor stays; whether the side panel becomes a picker that
  opens the shared editor.
- **First step:** compare `components/SelectionPage.tsx` /
  `ProfileManager.tsx` with `components/ProfileList.tsx`.

### 7. Browser tests

- **Decided:** worth having. Load the built extension in Chromium and serve
  the saved pages in place of the portal, never contacting the real one.
- **Serving saved pages is not enough to keep the browser away from the
  portal.** Even with `context.route()` answering every request, Chromium
  opened 42 connections to `hsmportal.telushealth.com` in one run
  (2026-12-21; the network blocked them). `--proxy-server` below sends them
  to a closed port on this machine instead. Always use it. Checked with a
  logging proxy: none got past it, and the pages still load.
- **What works:** with `ext` the path to `.output/chrome-mv3`:

  ```js
  const context = await chromium.launchPersistentContext("", {
    headless: true,
    channel: "chromium", // the headless shell does not load extensions
    args: [
      `--disable-extensions-except=${ext}`,
      `--load-extension=${ext}`,
      "--proxy-server=http://127.0.0.1:9", // never reach the real portal
    ],
  });
  ```

  Then `context.route()` answers `https://hsmportal.telushealth.com/**`
  with a saved page. In the service worker, `chrome.runtime.getContexts()`
  with `contextTypes: ["SIDE_PANEL"]` shows whether the side panel opened.

- **Open:** whether CI should run them (it would need
  `npx playwright install chromium`).
- **First step:** turn this round's two manual checks (the "Add provider"
  button opens the side panel; one message per save) into tests.

### 8. A smaller content script

- **Decided:** not urgent. Checking profiles with Zod (change 3) brought
  Zod into the content script, which grew from 35 kB to 125 kB, and it
  loads in every portal frame.
- **Open:** `zod/mini`, or saving whether each profile is valid when it is
  saved so the content script only reads a flag.
- **First step:** measure how long the content script takes to start on a
  slow machine before changing anything.
