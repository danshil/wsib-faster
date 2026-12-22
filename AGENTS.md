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
- **Saved portal pages can hold a sign-in token.** Before opening or sharing a
  "Webpage, Complete" capture, delete every `index-*.js.download` in it (see
  `docs/portal-scripts.md`). Keep captures out of the repository.
- **Never contact the real portal** from tests, scripts or a browser. Serving
  saved pages is not enough: Chromium still connects to the portal's hosts
  unless it is started with `--proxy-server=http://127.0.0.1:9`. Use the
  recipe in `docs/REVIEW.md`, item 7.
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
| `entrypoints/content.ts`  | The only content script. Runs every enabled feature, in every frame of the portal's two hosts.                         |
| `features/*.ts`           | One file per feature, made with `defineFeature` (id, label, default, `run`). Register new ones in `features/index.ts`. |
| `portal/fields.ts`        | Names and ids of portal form fields. When TELUS renames a field, change it here.                                       |
| `shared/`                 | Zod schemas, storage items (`shared/storage.ts`), backup import/export logic.                                          |
| `components/`             | React UI for the side panel and options page (shadcn/ui on Radix, Tailwind).                                           |
| `hooks/`                  | React hooks shared by the UI (e.g. `useFileDrop`).                                                                     |
| `entrypoints/background/` | Opens the side panel on portal tabs. `config.ts` lists the portal hosts (`PORTAL`).                                    |
| `test/`                   | Vitest tests, mostly run against the captured portal pages.                                                            |
| `docs/REVIEW.md`          | State of the project, decisions that stand, and the to-do list. Read it before starting new work.                      |
| `docs/portal-scripts.md`  | Excerpts of the portal's own JavaScript (text limits, `toggleBox`, `disableButtons`…) that the code works around.      |

## Portal facts worth knowing

- The outer site (`providerportal.telushealth.com`, forms at
  `/external/wsib-submit-new-wsib-form`) is a single-page app. It loads the
  old Struts forms (`hsmportal.telushealth.com/reports/*.do`) in the iframe
  `#external-app-iFrame`. The extension runs on those two hosts only.
- Form fields are named `dataElements(<name>)`; use `dataElement()` and
  `byDataElement()` from `portal/fields.ts`.
- Set values through `utils/autoFill.ts` (it fires `change`) and say
  explicitly whether to overwrite. Tick boxes with `click()` so the portal's
  own handlers run.
- Fill boxes automatically only inside `trackFilling` (`features/filled.ts`),
  so they are marked and "Undo all" covers them.
- When a feature starts or stops using a portal field, update the list in
  `portal/pages.ts`, which drives the "portal changed" warning.
- Province lists are filled by portal JavaScript after a country is chosen,
  so they are empty in the captured pages.
- The portal's own scripts set some rules that are not in the HTML (text
  limits, which handler runs on click or focus). They are quoted in
  `docs/portal-scripts.md`; check there before guessing.
- A feature that fills in the form or adds controls to it sets
  `editsForm: true`. `runFeatures` then skips it on pages shown read-only
  (every field disabled); don't repeat that check inside the feature.
- Never click the portal's navigation for the user, e.g. "Create a new
  Form" (`createViewButton`).

## Commands

```bash
npm run dev       # WXT dev build with live reload
npm run build     # production build in .output/
npm test          # Vitest
npm run check     # prettier --check, eslint, tsc
npm run format    # prettier --write
```
