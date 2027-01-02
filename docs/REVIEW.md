# WSIB Faster: state of the project and to-do list

Last updated 2027-01-02. This page is for whoever works on the project next,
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
- `npx vitest run`: 437 tests in 18 files pass. Most run the features against
  the anonymized portal pages in `test/fixtures/portal/`.
- `npm run build` passes. The build is about 809 kB: the content script is
  76 kB (see change 27). The side panel and settings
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

18. **Provider and location details are filled in only when they should be**
    (2026-12-22):
    - A page that was filled on an earlier visit is left alone. On the Health
      Professional pages, that is when the invoice number, HST number, phone
      or fax holds something; on Form 8's page 4, only blank fields are filled.
      (If the portal itself ever pre-fills one of those four for someone, their
      new forms are not filled until they choose a profile.)
    - After that, only choosing a profile changes the form: in the bar, or in
      the side panel for the tab beside it (`shared/profile-choice.ts`). Other
      tabs, deleting, renaming, "Create New" and saving other profiles do not.
      Saving the profile in use in the side panel does.
    - Choosing one leaves nothing of the previous profile and keeps what was
      typed, except that the address always changes as a whole. Choosing a
      provider leaves the location's fields alone, and the other way round.
    - Designation "Other" shows the menu's blank option, and the FAF's text box
      is cleared when a listed designation is chosen.
    - The bar shows the profiles found on that form, or "Choose…".
    - Replayed in Chromium with the owner's captured pages. The search page's
      defaults (NOCLAIM, Form 8) were checked the same way: they fill in.

19. **The disclaimer is accepted however long it takes to appear**
    (2026-12-22). WSIB Faster stopped looking for the Accept button after one
    second, and gave up if the button came before its text. It then neither
    accepted the disclaimer nor remembered the text accepted by hand, so every
    login failed the same way, as the owner reported. It now looks until both
    are there, but only while the address is
    `providerportal.telushealth.com/disclaimer`: it stops on leaving that page.
    On the outer portal's other pages it only listens for a change of address,
    because the portal moves to the disclaimer without loading a new page; it
    does not run in the frame with the forms. The owner agreed to this without
    the page's own code, so it is not confirmed that slowness was the cause on
    the real portal: ask after a login with the new build.

20. **Form 8 keeps to one provider** (2026-12-22, as decided with the owner).
    Its details are on two pages that open one at a time (invoice and HST
    numbers on page 2, signature and designation on page 4), so no page can
    correct the other. The provider chosen last, on either page, is the
    form's, and the other page follows when it is opened. WSIB Faster keeps
    `form8Providers` in session storage: for each Form ID, that provider and
    the ones pages 2 and 4 were filled from.
    - After a switch, a message stays on every page of the form until the
      other page is opened, which then replaces the previous provider's
      details and keeps what was typed. The form can still be submitted
      without opening it, and the Submit Confirmation page shows no message.
    - Two open forms are not mixed up: page 4 is never filled from a choice
      made for another form. If the form's provider is not known (Chrome
      restarted), page 4 stays as it is and a message asks to choose. Page 2
      recognizes a form filled earlier by its invoice and HST numbers.
    - A signature that is not the provider's is kept, with a message. A
      designation picked by hand gets none: "Other" is not in Form 8's list.
    - Choosing a provider does not change "Health Professional Name", which the
      portal fills in and WSIB Faster does not touch.

21. **The `tabs` permission is gone** (2026-12-22), and with it Chrome's "Read
    your browsing history" warning. In its place are `host_permissions` for the
    portal's two sites, which add no warning, and `activeTab`. Removing `tabs`
    alone breaks the toolbar button: it no longer finds an open portal tab, and
    the side panel is never allowed.
    - The button works as before: it switches to an open portal tab, opens the
      portal in a new or blank tab, opens a new tab from another site, and
      opens the side panel on the portal. The one difference: on Chrome's own
      pages, such as Settings, it opens the portal in that tab, because Chrome
      does not tell them from a new tab.
    - Checked in Chrome for Testing 158 by clicking the real toolbar button
      (CDP `Extensions.triggerAction` on a target of type `tab`, with
      `--enable-unsafe-extension-debugging`, under Xvfb).

22. **Date keys** (2026-12-22): in date boxes, `t` and `y` fill in today and
    yesterday, and `+7`, `6/3`, `6/3/26` and `06032026` become the full date.
    Design: `docs/superpowers/specs/2026-12-22-date-keys-design.md`.
    - The portal's calendar turned `6/3` and `06032026` into today, and
      emptied the box after `6/3/26`, without saying so. It still does this
      with text the date keys leave alone, such as `6` or `13/45`.
    - The date is completed before the calendar closes; on `blur` is too late.
    - Tested against the same calendar (bootstrap-datepicker 1.4.0, with
      jQuery 1.12.4; the portal has 1.7.1). Both are dev dependencies, with
      known `npm audit` warnings, and are not in the extension. Also checked
      with real keys in Chromium on saved pages, with the portal's own files.

23. **"&" becomes "and" as you type** (2026-12-22), or when pasted, with one
    space on each side. The field still turns pink for `<` and `>`, and for an
    "&" when "and" would go over the field's limit. Text already in the form,
    or filled in from a profile, is not changed until the user types in that
    field. The setting keeps its id, `notifyIfInvalidCharacters`.

24. **Filled boxes are light green, with "Undo all"** (2026-12-22). Design:
    `docs/superpowers/specs/2026-12-22-filled-boxes-design.md`; code:
    `features/filled.ts`. It covers what WSIB Faster fills by itself or when a
    profile is chosen, not what the clinician does with a button.
    - In memory only, and gone when the page reloads. Editing a box, or one
      part of an address, takes it out of the undo.
    - A box left blank after an undo is filled again when the page is next
      opened: it looks like a new form.
    - Dropped from the December plan: marking boxes that differ from the
      profile on later visits. It would flag every deliberate change.

25. **"Report a problem or suggest an idea"** (2026-12-22): a link to the
    GitHub issue list, at the bottom of the side panel and the settings page,
    with a reminder that issues are public.

26. **A warning when the portal changes** (2026-12-22): when a field WSIB
    Faster uses is missing from a page it knows, or a form has a newer version.
    Design: `docs/superpowers/specs/2026-12-22-portal-change-design.md`; the
    fields per page are in `portal/pages.ts`. "Report it" opens a GitHub issue
    already written, with no field values, Form ID or address. It says nothing
    on the owner's nine saved real pages.

27. **A smaller, faster content script** (2026-12-22): 137 kB to 76 kB, and
    under half the start-up time on a slowed-down CPU (about 117 ms to 52 ms,
    noisy). The profile rules use `zod/mini`, and are set up only on pages that
    need a profile (`shared/active-profiles.ts`). Old and new rules gave the
    same results and messages on 200,000 generated profiles.
    `shared/zod-messages.ts` restores Zod's English messages for the side
    panel and the settings page. `shared/backup.ts` keeps the full Zod: it
    only loads on the settings page.

28. **An earlier start** (2026-12-22): the content script runs at
    `document_end`, not `document_idle`. With images taking 0.4 s, boxes fill
    after about 60 to 90 ms instead of 250; with fast images there is no
    difference. Every element ended up the same on seven saved real pages and
    three fixtures. The disclaimer was checked on a made-up page only, as the
    outer portal's own code cannot be captured.

29. **"Paste from Epic"** (2027-01-02): a box beside page 1 of Form 8 and the
    FAF fills in the patient's details from a pasted SmartPhrase. Design and
    format: `docs/superpowers/specs/2027-01-02-epic-paste-design.md`; code:
    `features/epic-paste.ts`. Nothing is stored, and the pasted text is never
    put in the box. "How do I set this up?" opens a help page
    (`components/EpicHelp.tsx`) with the SmartPhrase to copy.
    - The background must not import code the side panel or settings page also
      uses: the build bundles that with React, which crashes the background as
      it starts. `test/background.test.ts` checks this.
    - Checked in Chromium with the built extension, a real clipboard and the
      fixtures. Not yet tried on the live portal, or with text copied from Epic.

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
- Features are not tied to page addresses (2026-12-22; this was item 4 below,
  with a walk through the live portal to collect them). Each feature already
  looks for its own fields and does nothing without them, so a second check
  would change nothing. Addresses could not do it anyway: they name the action
  that loaded a page, not the page. `FormSearchAction.do` can be the search
  results or page 1 of either form, `GenericForm.do?…page=2` is page 2 of
  either form, and FAF page 1 has one address when new and another on coming
  back.

Two findings from the review were checked and withdrawn; don't raise them
again without new evidence:

- _Storage watchers are not removed when the extension reloads._ When an
  extension reloads, Chrome cuts off the old content scripts: they stop
  getting storage events, so a leftover watcher does nothing.
- _Content scripts can't read `session:` keys._ The background calls
  `storage.session.setAccessLevel("TRUSTED_AND_UNTRUSTED_CONTEXTS")` on start,
  before any portal page can ask.

## To do first: bugs

None known. A, B and C from the code review of 2026-12-21 are done: see
changes 17 to 20.

## To do later

Each entry says what is decided, what is still open, and the first step.
Items 1 to 3 need a short design document, approved by the owner, before
any code (use `docs/superpowers/specs/`). Items 1 to 5 and 8 are closed: see
"Decisions that stand" and changes 21 to 28.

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
