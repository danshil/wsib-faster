# Review follow-up Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the bugs the December review found, apply the owner's decisions, and leave a clear roadmap for later sessions.

**Architecture:** Small, independent changes to the content-script features (`features/*.ts`), shared logic (`shared/`), the background worker and the side panel. Each task has its own tests and commit. The roadmap items (marked auto-fill and the rest) are not built here; Task 12 writes them into `docs/REVIEW.md`.

**Tech Stack:** WXT 0.21, TypeScript 7, React 19, Zod 4, Vitest 5 with happy-dom, saved portal pages in `test/fixtures/portal/`.

**Spec:** `docs/superpowers/specs/2026-12-16-review-follow-up-design.md`

## Global Constraints

- Canadian spelling in comments, UI text, docs and commit messages.
- No personal or patient data, tokens or WSIB IDs in anything committed.
- Explicit imports (`imports: false`); set field values through `utils/autoFill.ts`.
- Before each commit: `npm run check` and `npx vitest run` pass.
- Version stays `0.0.0`.
- Portal hosts: `providerportal.telushealth.com`, `hsmportal.telushealth.com`.
- Text limits: understandingDesc 120, diagnosis 55, treatmentPlanDetails 90.

## Review Focus

1. The portal disables its buttons by setting the `.disabled` property during a save; the top copies must follow (Task 6 test sets the property, not the attribute).
2. A clinician with no saved profiles opens the Health Professional page: the bar shows "Add provider" / "Add location", with no errors (Task 4).
3. The portal's disclaimer text changes: the new text is not auto-accepted until the user accepts it once (Task 2).
4. A leftover `fixCreateForm` setting or `session:createNewTelusForm` flag from an older version: nothing clicks "Create a new Form" (Task 1).
5. The chosen profile was imported and fails the rules: the form is not filled from it, and the bar says it needs fixing (Tasks 3 and 4).

---

### Task 1: Remove "Open new forms directly"

**Files:**

- Delete: `features/create-form.ts`
- Modify: `features/index.ts` (remove from both lists), `test/content.test.ts` (remove the two tests that expect the click; keep "selects 'Create a new Form' on the entry page"), `test/selectors.test.ts` (remove "search page has the 'Create a new Form' button")

- [ ] **Step 1: Write the failing test** in `test/content.test.ts`, `describe("create-a-new-form workflow")`: `it("never clicks the 'Create a new Form' button, even with an old flag set")`. Set `session:createNewTelusForm` to `true` and `local:settings` to `{ fixCreateForm: true }`, load `formSearch`, run every feature in `features` the way `entrypoints/content.ts` does (`for … await f.run({})`), and expect a click spy on `input[name="createViewButton"]` not to have been called.
- [ ] **Step 2:** `npx vitest run test/content.test.ts`. Expected: FAIL (the spy is called).
- [ ] **Step 3:** Delete the feature and its references as listed above.
- [ ] **Step 4:** `npx vitest run`. Expected: PASS.
- [ ] **Step 5:** Commit: "Remove 'Open new forms directly': never click Create a new Form".

### Task 2: Disclaimer: remember the text only when it is accepted

**Files:**

- Modify: `features/disclaimer.ts`, `shared/storage.ts` (add `legalContent: storage.defineItem<string>("local:legalContent", { fallback: "" })`)
- Test: `test/content.test.ts` (new `describe("disclaimer")`)

**Interfaces:**

- Produces: `storageConfig.legalContent`; `findAndClickDisclaimerButton(): Promise<void>` keeps its name.

- [ ] **Step 1: Write the failing tests** (build the page with the two ids from `selectors.test.ts`: the accept button and the page-description label):
  - `it("does not remember the text until Accept is clicked")`: run once, no click; expect `legalContent` to be `""`.
  - `it("remembers the text when the user clicks Accept, and accepts it next time")`: run, user clicks, expect stored text; rebuild the page, run, expect the button to be clicked once.
  - `it("does not accept changed text")`: store "Terms v1", show "Terms v2", run, expect no click.
- [ ] **Step 2:** Run; expected FAIL on the first two.
- [ ] **Step 3:** When the stored text differs, add a `click` listener (`{ once: true }`) on the accept button that saves the shown text; keep auto-clicking when it matches. Update the feature's description: "Only when its text matches one you have accepted before."
- [ ] **Step 4:** Run; expected PASS. **Step 5:** Commit: "Disclaimer: remember the text only when it is accepted".

### Task 3: Profiles that break the rules never fill the form; import keeps one per label

**Files:**

- Modify: `shared/active-profiles.ts`, `shared/backup.ts`
- Test: `test/autofill.test.ts`, `test/backup.test.ts`

**Interfaces:**

- Produces: `loadActiveProfiles()` returns `{ providers, locations, provider, location, needsFixing: Set<string> }`. `provider`/`location` are picked only from profiles that pass `ProviderSchema` / `LocationSchema` (last chosen if valid, else the valid default). `needsFixing` holds the labels of profiles that fail, for the bar (Task 4).

- [ ] **Step 1: Write the failing tests:**
  - autofill: `it("does not fill from a chosen profile that needs fixing")`: a provider with a 40-character `providerName` chosen in `lastProviderName`; after the fill, `providerSignature` is unchanged.
  - backup: `it("keeps one profile per label from a file that repeats one")`: `mergeByName([], [a1, a2])` (same label) gives `merged` of length 1, equal to `a2`, and `added` 1.
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** Validate with the existing schemas in `loadActiveProfiles`; dedupe `incoming` by label (last wins) at the start of `mergeByName`. Note the content-script size change in the commit message.
- [ ] **Step 4:** Run; expected PASS. **Step 5:** Commit: "Profiles that need fixing never fill the form; import keeps one per label".

### Task 4: Profile bar offers "Add" instead of hiding; marks profiles that need fixing

**Files:**

- Modify: `features/profile-picker.ts`, `entrypoints/background/index.ts`, `entrypoints/background/scripts.ts`
- Test: `test/autofill.test.ts` (replace "stays hidden when no profiles are saved"), new `test/background.test.ts`

**Interfaces:**

- Consumes: `loadActiveProfiles().needsFixing` (Task 3).
- Produces: message `{ type: "openSidePanel" }` from content script to background. `openSidePanel(tabId: number): Promise<void>` in `entrypoints/background/scripts.ts` calls `browser.sidePanel.open({ tabId })` and, if that rejects, `browser.runtime.openOptionsPage()`. The `onMessage` listener must call it without awaiting anything first (the click's user gesture must still count).

- [ ] **Step 1: Write the failing tests:**
  - `it("offers Add provider and Add location when none are saved")`: no profiles; the bar is present and not `hidden`; it has buttons named "Add provider" and "Add location"; clicking one calls `browser.runtime.sendMessage` with `{ type: "openSidePanel" }`.
  - `it("marks a profile that needs fixing")`: its option text ends with " (needs fixing)" and is `disabled`.
  - background: `it("opens the side panel, or settings if it cannot")`: stub `sidePanel.open` to reject; expect `runtime.openOptionsPage` called.
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** In each labelled control, show the select when its list has entries, else an "Add provider" / "Add location" button (portal classes `button button_hover`). Remove the `bar.hidden` logic.
- [ ] **Step 4:** Run; expected PASS. **Step 5:** Commit: "Profile bar: offer Add instead of hiding; mark profiles that need fixing".

### Task 5: One toast container in the side panel

**Files:** Modify `components/ProfileManager.tsx` (remove `<Toaster>`), `components/SelectionPage.tsx` (render one `<Toaster position="bottom-center" />` after the `FieldSet`).

- [ ] **Step 1:** Make the change.
- [ ] **Step 2:** Verify in Chromium with the built extension (the review's Playwright script): saving a provider leaves one `[data-sonner-toaster]` and one `[data-sonner-toast]`.
- [ ] **Step 3:** Commit: "Side panel: one toast container, so each message shows once".

### Task 6: Top copies of the form buttons follow the originals

**Files:** Modify `features/double-navigation.ts`. Test: `test/content.test.ts` `describe("doubleNavigation")`.

**Interfaces:**

- Produces: copies keep inline handlers and accesskeys; every `id` inside a copy becomes `wsib-faster-top-<id>`; the copied `#footerUp` becomes `id="footerDown"`.

- [ ] **Step 1: Write the failing tests** on `form8HealthProfessional`:
  - `it("leaves the portal's ids on its own buttons")`: after `doubleNavigation`, `document.getElementById("saveButton")` is the bottom (original) button, and `#wsib-faster-top-saveButton` exists above it.
  - `it("disables the top copy when the portal disables its button")`: set `original.disabled = true` (the property); after a microtask the copy is disabled; set it back to `false`, and the copy follows.
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** Prefix the copy's ids; add one `MutationObserver` per pair on `attributeFilter: ["disabled"]`, copying `original.disabled` to the copy. Rewrite the comment in `run()` to say why.
- [ ] **Step 4:** Run; expected PASS. **Step 5:** Commit: "Top form buttons: keep the portal's ids on its own buttons and mirror disabled".

### Task 7: "Discussed return to work": also fire focus (FAF)

**Files:** Modify `features/discussed-rtw.ts`, `AGENTS.md` (delete the "Some answers are deliberately not automatic…" bullet). Test: `test/content.test.ts`.

- [ ] **Step 1: Write the failing test:** `it("fires focus on the FAF's Yes, so the portal hides the 'If no, when' date")`: a `focus` listener on the Yes radio is called once.
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** After `click()`, dispatch `new FocusEvent("focus")` on the chosen radio (an event, not `.focus()`, so the page does not scroll). Fix the comment: Form 8's radios have no handler; the FAF's runs `toggleBox` on focus.
- [ ] **Step 4:** Run; expected PASS. **Step 5:** Commit: "Discussed RTW: fire focus so the FAF hides its 'If no' date".

### Task 8: Text limits from the portal, with the portal's code quoted

**Files:** Modify `portal/fields.ts` (`textareaLimits`: 120, 55, 90; comment pointing to the doc), `test/content.test.ts` (expected values). Create `docs/portal-scripts.md`.

- [ ] **Step 1:** Update the tests to 120 / 55 / 90 (counter text "0 / 120", "13 / 55").
- [ ] **Step 2:** Run; expected FAIL. **Step 3:** Change the values.
- [ ] **Step 4:** Write `docs/portal-scripts.md`: what was captured (Form 8 pages 1, 3 and 4, FAF page 1, `common.js`), how and when, and whether WSIB Faster was running. Quote only: `check_length` and its three call sites; `triggerProvinceChange` (synchronous); both `toggleBox` versions and the FAF `rtwDiscussion` `onfocus`; `checkOnly`; the RTW-duties toggles; `disableButtons` / `enableButtons`; the form-button and "Create a new Form" `onclick`s; the outer page URL `/external/wsib-submit-new-wsib-form` and iframe `#external-app-iFrame`. No tokens, names or IDs.
- [ ] **Step 5:** Run; expected PASS. Commit: "Text limits: use the portal's own (120, 55, 90); quote the portal's scripts".

### Task 9: Keyboard-shortcut titles that make sense on a Mac

**Files:** Modify `features/shortcut-titles.ts`. Test: `test/content.test.ts`.

**Interfaces:** Produces `shortcutLabel(key: string, isMac: boolean): string`, returning `"Control + Option + S"` on a Mac and `"Alt + S"` otherwise. Detect a Mac from `navigator.userAgentData?.platform ?? navigator.platform`.

- [ ] **Step 1:** Tests: `shortcutLabel("s", true)` and `shortcutLabel("s", false)` as above. **Step 2:** FAIL. **Step 3:** Implement, and drop the always-true `if`. **Step 4:** PASS. **Step 5:** Commit: "Shortcut titles: Control + Option on a Mac".

### Task 10: Run only on the portal; small cleanups

**Files:** Modify `entrypoints/content.ts`, `entrypoints/background/config.ts`, `entrypoints/background/index.ts`, `features/disclaimer.ts`, `shared/storage.ts`. Test: new cases in `test/background.test.ts`.

**Interfaces:** `config.ts` exports `PORTAL = { HOME: "https://providerportal.telushealth.com/", MATCHES: ["https://providerportal.telushealth.com/*", "https://hsmportal.telushealth.com/*"], NEW_TABS }` and `isPortalUrl(url: string): boolean`. `content.ts` uses `PORTAL.MATCHES`.

- [ ] **Step 1:** Tests: `isPortalUrl` is true for both hosts and false for `https://www.telushealth.com/`; the content script's `matches` equals `PORTAL.MATCHES`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement; disclaimer pattern `https://providerportal.telushealth.com/disclaimer*`; move the `settings` doc comment above `settings`.
- [ ] **Step 4:** PASS, and check `.output/chrome-mv3/manifest.json` after `npm run build`. **Step 5:** Commit: "Run only on the portal's two hosts; rename the URL constant".

### Task 11: Tooling: Node 26 in CI; lint the tests

**Files:** Create `.nvmrc` (`26`). Modify `.github/workflows/ci.yml` (`node-version-file: .nvmrc`), `eslint.config.js` (drop `"**/*.test.*"` from `ignores`), any test files ESLint flags.

- [ ] **Step 1:** Remove the ignore; `npx eslint`. Expected: a list of findings (or none).
- [ ] **Step 2:** Fix each finding in the tests (no rule switched off without a comment saying why).
- [ ] **Step 3:** `npm run check` passes. **Step 4:** Commit: "CI on Node 26; lint the tests too".

### Task 12: Rewrite docs/REVIEW.md and update AGENTS.md

**Files:** Rewrite `docs/REVIEW.md`. Modify `AGENTS.md` (layout table: `docs/portal-scripts.md`, `docs/REVIEW.md`; portal facts: iframe and outer URL).

- [ ] **Step 1:** `docs/REVIEW.md` sections: current state (verified how, test counts); what this round changed; decisions that stand (the spec's "Not changing"); **To do**, one entry per roadmap item in the spec, each with what is decided, what is open, and the first step. Include the walkthrough rule: no patient data is collected, and a session that cannot avoid the one screen showing it stops and says so.
- [ ] **Step 2:** `npm run check`. **Step 3:** Commit: "Rewrite the review as current state plus a to-do list".

### Finish

- [ ] `npm run check`, `npx vitest run`, `npm run build` all pass.
- [ ] Push `claude/bold-wright-vc1lji`, then fast-forward `main` to it and push (the owner allowed pushing to main).
