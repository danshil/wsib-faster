# wsib-faster: project review (December 2026)

I reviewed the whole codebase and checked it against 16 saved pages from the
portal (`WSIB_Site.zip`). Every selector the extension uses was compared with
the real markup. Where this document says "verified", it means I checked it
against those pages or ran it in a headless browser.

---

## 0. Page flow (from the MHTML capture)

The portal is a modern React shell (`providerportal.telushealth.com`). It hosts
a legacy Struts/JSP app (`hsmportal.telushealth.com/reports/*.do`) in an
**iframe**. That is why the content scripts run with `allFrames: true`.

| #   | File in zip            | Frame URL                   | What it is                                                                                                      |
| --- | ---------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1   | Legal disclaimer       | `providerportal/disclaimer` | Accept button `#shellrewrite_disclaimer_legaldisclaimer_button_accept`                                          |
| 2   | Home page              | `providerportal/`           | Portal landing                                                                                                  |
| 3   | Submit a new WSIB form | `EntryAction.do`            | "What would you like to do?" (`select#userAction`: `create` / `view`)                                           |
| 4   | … Create a new Form    | `SelectProfileAction.do`    | Same plus Service Location (`GET_WORK_LOCATION`), role, WSIB location ID, BACK/CONTINUE                         |
| 5   | … 1 / 2 / 3            | `FormSearchAction.do`       | Search/create: `claimNumber` (maxlength 8), `formType` (`Form8`/`Form26`/`FAF`), results, CREATE ENGLISH/FRENCH |
| 6   | Form 1–5               | `GenericForm.do?page=1..5`  | **Form 8**: Worker details, Health professional, Clinical, Treatment & RTW, Instructions                        |
| 7   | FAF 1–4                | `GenericForm.do?page=1..4`  | **FAF**: Worker details, Health professional, Treatment & RTW, Instructions                                     |

---

## 1. Do you need WXT?

**Keep it, but switch off its auto-imports.**

WXT is doing real work for you:

- It generates the manifest and handles MV3 bundling for four content scripts,
  a background worker and two pages.
- `storage.defineItem` with **versioned migrations** is already in use (v1→v3
  of `savedProviders`/`savedLocations`), along with `.watch()`, `snapshot()`
  and `restoreSnapshot()`. You would otherwise have to rewrite and re-test all
  of that.
- `MatchPattern`, `wxt:locationchange`, dev-mode reloading, `wxt zip`, and
  Firefox builds if you ever want them.

Replacing it with plain Vite plus a hand-written manifest is doable, roughly
150 lines of your own glue. The result is less reliable, not more.

The part of WXT that _is_ unnecessary complexity is **auto-imports**.
`Options.tsx` uses `Features` and `ErrorFallback`, and many files use
`toCapitalize`, `autoFill`, `errorCheck` and `storage`, all without import
statements. That makes the code hard to read and hard for tools to follow. It
is also why the AI instruction files got confused about where things come
from. Recommendation: set `imports: false` in `wxt.config.ts` and add explicit
imports, for example `import { storage } from "wxt/utils/storage"`.

## 2. Dependencies

Already removed on this branch: `next-themes` (it was imported but never
mounted, so toasts ignored your dark-mode toggle), `@radix-ui/react-progress`
(unused) and `@types/chrome` (WXT ships its own browser types).

Further cuts, roughly in order of value:

| Dependency                                                                  | Why it can go                                                                                                                                                  | Replace with                                                                                                             |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `react-markdown` (+ the remark/unified tree)                                | Only used to render README.md on the options page                                                                                                              | Write the options text in JSX, or convert at build time                                                                  |
| `cmdk` + `components/ui/command.tsx` + `combobox.tsx`                       | Only used for the country/state pickers                                                                                                                        | Radix `Select` (already a dep) with Canada/USA pinned at the top, or a native `<select>` (typing a letter already jumps) |
| Individual `@radix-ui/react-*` packages **and** the `radix-ui` meta-package | Both are listed. npm dedupes them, so there is no bundle cost, but `package.json` has 10 entries where 1 would do and two import styles across `components/ui` | Pick one: `radix-ui` (the current shadcn default)                                                                        |
| `babel-plugin-react-compiler` (RC)                                          | Brings a Babel pass and an RC dependency, for a ~15-field form                                                                                                 | Remove; nothing here is slow                                                                                             |
| `@tailwindcss/vite`, `tailwindcss`                                          | Build tools listed under `dependencies`                                                                                                                        | Move to `devDependencies`                                                                                                |
| `downloads` permission                                                      | Only used for the JSON export                                                                                                                                  | `<a download>` with a blob URL, which also removes an install warning                                                    |
| Unused shadcn files: `dialog.tsx`, `label.tsx`, `card` pieces, etc.         | shadcn copies whole components                                                                                                                                 | Delete what you do not import                                                                                            |

The extension is about 0.9 MB, and about 750 kB of that is the side panel and
options page. Size does not matter much for an extension, because it loads
from disk. What matters is **surface area**: every dependency is another thing
to update and another breaking change waiting to happen. The Vitest breakage
below came from exactly that.

`tailwind.css` also redefines Tailwind's entire default `@theme` (spacing,
breakpoints, text sizes). That block is a no-op and can be deleted.

## 3. Visuals (done on this branch)

The side panel used shadcn's neutral black-and-white theme. I took the
portal's actual tokens from its stylesheets:

- `#4B286D` TELUS purple for the header and primary buttons
- `#66CC00` WSIB tab-bar green
- `#2C2E30` text, `#D8D8D8` borders, `#F7F7F8` subtle backgrounds
- 4px corners
- Roboto, the portal's own UI font

I mapped these onto the shadcn CSS variables in `assets/tailwind.css` and
added a dark-mode version. The side panel now has a slim purple header with a
green rule, echoing the portal chrome. The settings and theme buttons sit
inside it instead of being absolutely positioned over the form.

Optional next step: bundle Roboto with `@fontsource/roboto` (about 40 kB for
two weights). Without it the panel falls back to Helvetica/Arial, which is
close and also matches the Arial in the legacy iframe.

## 4. A better structure

> **Update:** the fixture tests are now in place: anonymized pages are in
> `test/fixtures/portal/` (rebuild them with `scripts/build-portal-fixtures.py`),
> and the tests are in `test/`. On their first run they caught one error in this
> review (see "Profile values overwrite portal pre-fills" in §5).

The current shape is one `content.ts` file with 15 features, plus three more
content scripts. Each script independently reads settings and runs in every
frame. Features are wired by `if (settings.x) doX()`, and the selectors are
spread across functions. Several have quietly drifted from the live site (see
§5). Nothing would tell you, because no test loads real portal HTML.

Proposed layout:

```
src/
  portal/
    fields.ts          # ONE registry of portal fields: name, page, maxlength, kind
    pages.ts           # page detectors: isForm8Page(doc, n), isEntryPage(doc), ...
  features/
    expand-working-area.ts
    date-shortcuts.ts
    fit-field-sizes.ts
    fill-provider-location.ts
    ...                # each: export default defineFeature({ id, label, defaultOn, appliesTo, run })
  content.ts           # single content script: load settings once, run applicable features
  sidepanel/  options/  # React UI
  shared/               # schemas, storage items, types
test/
  fixtures/*.html       # the 008.html frames extracted from your MHTML files
  features/*.test.ts    # run each feature against the real page in happy-dom
```

Why this is better:

1. **Fixture tests catch selector drift.** The MHTML pages you already saved
   become regression tests. A test like "on Form 8 page 2, provider fields get
   filled" would have flagged the `PROFILE_ACTION` and BACK-button drift
   below.
2. `featureList` labels, defaults and code live together, so a label cannot
   disagree with the behaviour again (see "Auto-click 'No'" in §5).
3. There is one place for field limits. The side-panel Zod schema can import
   `maxlength` values from `portal/fields.ts` instead of duplicating numbers.
4. Each page load reads settings once instead of four times, and there is one
   `defineContentScript`.

## 5. Bugs and drift found

Fixed on this branch:

| Issue                                               | Detail                                                                                                                                                                                                                                                            |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Import fails on a fresh install**                 | `proceedWithImport()` read `importData` state in the same tick it was set (React state updates on the next render), so it always hit "No data to import". It now receives the data directly.                                                                      |
| "Clear all data" not awaited                        | It showed success before the clear finished.                                                                                                                                                                                                                      |
| "Fix Create a new Form" was dead                    | It listened on `select[name="PROFILE_ACTION"]`, which no longer exists. The page now uses `select#userAction`. Both selectors are now accepted.                                                                                                                   |
| FAF "Other" designation never filled                | The FAF designation `<select>` has no "Other" option, only a free-text `designationOther` box, which nothing filled.                                                                                                                                              |
| Country search did not work by name                 | cmdk filters on the option `value` ("DEU"), so typing "Germany" found nothing. Labels are now passed as `keywords`. The popover width also used Tailwind v3 syntax (`w-[--x]`).                                                                                   |
| Country picker narrower than the other inputs       | Fixed.                                                                                                                                                                                                                                                            |
| Toast theme ignored the light/dark toggle           | It came from `next-themes`, which was never mounted.                                                                                                                                                                                                              |
| Profile save mutated React state                    | `updatedProfiles.forEach(p => p.isDefault = false)` changed objects still held in state.                                                                                                                                                                          |
| `npm test` broken                                   | `wxt/testing` moved to `wxt/testing/vitest-plugin` in WXT 0.21.                                                                                                                                                                                                   |
| **Profile values could exceed the portal's limits** | Content scripts set `.value` directly, which **bypasses `maxlength`**. A 40-character provider name went into a 25-character field. The schema now enforces the portal's own limits (name 25, street 30, city 20, postal 11, phone/fax 15, other designation 50). |

Not changed; these need your decision:

| Issue                                              | Detail / suggestion                                                                                                                                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ⚠️ Auto-answering clinical questions               | `autoClickRadioButtons` ticks **"Able to"** for all 12 functional abilities (the label says "Auto-click 'No'"). `discussedRTW` answers "Yes". Both are clinical attestations on a legal form, and both default to **on**. I recommend defaulting them off and fixing the label. Better still, _highlight_ unanswered items instead of answering them.                                                                                   |
| `selectServiceLocation` only works for you         | It uses `import.meta.env.WXT_WORK_LOCATION`, a value baked in at build time, so it does nothing in anyone else's build. Instead, remember the last `GET_WORK_LOCATION` the user picked in `storage`.                                                                                                                                                                                                                                    |
| `fixBackButton` is dead                            | BACK now links to `providerportal.telushealth.com/wsib`; the site fixed it. Remove the feature.                                                                                                                                                                                                                                                                                                                                         |
| `autoSign` toggle visible but script never shipped | `signature.content.ts` has `include: DEV ? [...] : []`, so production builds exclude it. It also relies on a brittle `nth-child` selector chain.                                                                                                                                                                                                                                                                                        |
| Profile values overwrite portal pre-fills          | `storageFields` passes `overwrite` as `undefined`, which `autoFill`'s default parameter turns into `true`. So the chosen location replaces the address the portal pre-filled from the WSIB registration, and switching profiles mid-form re-fills. That is probably what you want, but it happens by accident: pass `true` explicitly. _(Corrected: an earlier version of this review said the opposite; the fixture tests caught it.)_ |
| USA location without a state                       | Falls back to province `"ON"`.                                                                                                                                                                                                                                                                                                                                                                                                          |
| Date buttons                                       | They dispatch only `keyup`; also dispatch `change`. They use a nonexistent class `button-hover` (the portal's is `button_hover`). FAF `discussionDT` is not in `dateFields`.                                                                                                                                                                                                                                                            |
| `notifyIfInvalidCharacters`                        | It forces `background: white` (hiding the disabled look) and calls `reportValidity()` on every keystroke, which pops a bubble. Check on `change` instead, or show inline text.                                                                                                                                                                                                                                                          |
| `doubleNavigation`                                 | The cloned table duplicates element ids and `accesskey`s.                                                                                                                                                                                                                                                                                                                                                                               |
| Import/export semantics                            | The dialog says "items with the same name will be overwritten". In fact the whole profile list is replaced, with no Zod validation of the file. "Export Providers" also includes `settings`. Clear-all wipes settings as well.                                                                                                                                                                                                          |
| `.env` is not git-ignored                          | Only `*.local` is. `assets/defaultProfiles.ts` reads `WXT_*` personal values but is unused; delete it.                                                                                                                                                                                                                                                                                                                                  |
| Stale docs                                         | `GEMINI.md` and `.github/copilot-instructions.md` mention `assets/options.tsx`, Radix Themes, and `dev:firefox`/`build:firefox` scripts, none of which exist. Wrong instructions make AI assistants worse. Replace both with one short `AGENTS.md`.                                                                                                                                                                                     |
| Small things                                       | Meaningless `"use client"` directives; typos `text-balances text-centre` in `Options.tsx`; an invoice-number regex that requires exactly 9 digits while the portal allows up to 15.                                                                                                                                                                                                                                                     |

## 6. Field lengths (the unfinished "fix textboxes" feature)

The portal sets `size` (drawn width) independently of `maxlength` (accepted
length). Street is drawn 110 characters wide but accepts 30, the initial is
drawn 35 wide but accepts 1, and so on. That is why the fields feel wrong.

On this branch, `fixTextboxes` now:

1. Shrinks **every** text input to `maxlength + 2` characters. This is
   generic, so new fields on the portal are covered automatically.
2. Keeps your known limits for the three free-text areas (`understandingDesc`
   121, `diagnosis` 56, `treatmentPlanDetails` 91) as one table, and adds a
   live **"n / max" counter** that turns orange near the limit and red if
   saved text is already over it.

I verified this by injecting the built content script into the real Form 8
pages 1 and 3.

## 7. The TypeScript errors in the provider/location fields

They were real errors, five in total, all in `ProfileManager.tsx`.

**Cause.** `ProfileManager` took `ProviderProps | LocationProps` and then
destructured it. Once it is destructured, TypeScript no longer knows that
_this_ `schema` belongs with _this_ `initialProfiles` and _this_ storage item.
Each becomes an independent union. Then
`profilesStorage.setValue(updatedProfiles)` fails, because the profiles could
be locations while the storage could be the provider list. The function
overloads only hid the problem from callers.

**Fix.** Make the component **generic over a single `T`**, and pass in
everything that differs: the schema, the profiles storage item and the
last-name storage item.

```tsx
function ProfileManager<T extends Provider | Location>(props: {
  schema: z.ZodType<T, T>;
  profilesStorage: WxtStorageItem<T[], …>;
  lastProfileNameStorage: WxtStorageItem<string | undefined, …>;
  initialProfiles: T[];
  …
})
```

`ProfileSelector` only ever needed names, so it now takes
`{ profileName: string }[]` and needs no overloads.

I also passed `control` to every `<Controller>` in
`ProviderFields`/`LocationFields`. Field names are now type-checked: a typo
such as `name="postalcode"` is a compile error instead of a silently empty
field.

`npm run type-check`, `eslint` and `vitest` all pass now.

## 8. Code-quality rating

**Overall: 6/10.** That is solid for a hand-built learning project, and the
instincts are good. What is missing is the guard-rails that keep it working as
the portal changes.

| Area                        | Score | Notes                                                                                                                                                               |
| --------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data modelling & validation | 8     | Zod schemas, discriminated `type`, versioned storage migrations. This is better than most projects.                                                                 |
| Privacy/safety posture      | 8     | No PHI stored, no network, clear README statement. The clinical auto-answers (§5) are the exception.                                                                |
| UI component code           | 6     | Clean React Hook Form usage. Lots of copy-pasted `<Controller>` blocks: a `<TextField name label />` helper would remove about 150 lines. Duplicate Toasters.       |
| Content scripts             | 5     | Readable and commented, but one big file, magic selectors, swallowed errors (`console.log` in catches), and dead features that nobody noticed.                      |
| Type safety                 | 5     | `strict` mode, but the build had 5 type errors, and auto-imports hide dependencies.                                                                                 |
| Testing                     | 2     | One test, for `toCapitalize`, and the runner was broken. Nothing tests the part most likely to break: the DOM selectors.                                            |
| Tooling & hygiene           | 5     | Prettier, ESLint and a `check` script are present but evidently not run before commits (type errors, broken tests). Dependencies are duplicated. AI docs are stale. |

**The three changes that would raise this the most:**

1. Add fixture tests built from your MHTML pages.
2. Use a feature-module structure with a single field registry.
3. Add a pre-commit or CI step that runs `npm run check && npm test`.
