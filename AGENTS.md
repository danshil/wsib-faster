# Instructions for coding agents

WSIB Faster is a Chrome extension (WXT + React + TypeScript) that speeds up
form entry on the TELUS Health WSIB eProvider portal. This file is the single
source of instructions for AI agents; `CLAUDE.md`, `GEMINI.md` and
`.github/copilot-instructions.md` only point here.

## Rules

- **Canadian spelling** everywhere: code comments, UI text, docs, commit
  messages (colour, behaviour, centre, cheque; `-ize` endings are fine).
  CSS and API names keep their own spelling (`color`, `text-center`).
- **No personal or patient data.** Never commit names, addresses, WSIB
  provider/location IDs, form IDs or claim details. Test pages in
  `test/fixtures/portal/` are anonymized; keep them that way (see its README).
- **Imports are explicit.** WXT auto-imports are off (`imports: false`).
  Import WXT helpers from `wxt/utils/...` and `wxt/browser`.
- Before committing, run `npm run check` (format check, lint, types) and
  `npm test`. A pre-commit hook does this once `npm install` has run.

- **Two TypeScript packages, on purpose.** `@typescript/native` is
  TypeScript 7 and provides `tsc`. `typescript` is an alias for
  `@typescript/typescript6`, the TypeScript 6 API that typescript-eslint
  still needs (TypeScript 7 has no JavaScript API before 7.1). Don't merge
  them; drop the alias once typescript-eslint supports TypeScript 7.

## Layout

| Path                      | What it is                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `entrypoints/content.ts`  | The only content script. Runs every enabled feature, in every portal frame.                                            |
| `features/*.ts`           | One file per feature, made with `defineFeature` (id, label, default, `run`). Register new ones in `features/index.ts`. |
| `portal/fields.ts`        | Names and ids of portal form fields. When TELUS renames a field, change it here.                                       |
| `shared/`                 | Zod schemas, storage items (`shared/storage.ts`), backup import/export logic.                                          |
| `components/`             | React UI for the side panel and options page (shadcn/ui on Radix, Tailwind).                                           |
| `hooks/`                  | React hooks shared by the UI (e.g. `useFileDrop`).                                                                     |
| `entrypoints/background/` | Opens the side panel on portal tabs.                                                                                   |
| `test/`                   | Vitest tests, mostly run against the captured portal pages.                                                            |

## Portal facts worth knowing

- The outer site (`providerportal.telushealth.com`) is a single-page app that
  iframes the old Struts forms (`hsmportal.telushealth.com/reports/*.do`).
- Form fields are named `dataElements(<name>)`; use `dataElement()` and
  `byDataElement()` from `portal/fields.ts`.
- Set values through `utils/autoFill.ts` (it fires `change`) and say
  explicitly whether to overwrite. Tick boxes with `click()` so the portal's
  own handlers run.
- Some answers are deliberately not automatic (e.g. functional abilities get
  a button, the signature gets a button): the clinician must still act.
- Province lists are filled by portal JavaScript after a country is chosen,
  so they are empty in the captured pages.

## Commands

```bash
npm run dev       # WXT dev build with live reload
npm run build     # production build in .output/
npm test          # Vitest
npm run check     # prettier --check, eslint, tsc
npm run format    # prettier --write
```
