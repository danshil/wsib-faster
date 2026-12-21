# Portal fixtures (anonymized)

Saved copies of the TELUS Health provider portal / WSIB eProvider Reporting
pages, used by the tests in `test/` and handy for working on the extension
offline. Open `index.html` in a browser to click through them in order.

## Pages, in workflow order

| File | Portal page |
|---|---|
| `00-disclaimer.html` | Legal disclaimer (outer portal page, `providerportal.telushealth.com/disclaimer`) |
| `01-entry.html` | "What would you like to do?" (`EntryAction.do`) |
| `02-select-profile.html` | Create a new Form, service-location selection (`SelectProfileAction.do`) |
| `03-form-search.html` | Search / create form (`FormSearchAction.do`) |
| `04-form-search-results.html` | Search results |
| `05-form-search-results-create.html` | Search results with CREATE ENGLISH / FRENCH |
| `form8-1` … `form8-5` | Form 8: Worker details, Health professional, Clinical, Treatment and RTW, Instructions (`GenericForm.do?page=n`) |
| `faf-1` … `faf-4` | FAF: Worker details, Health professional, Treatment and RTW, Instructions |

Pages 01 onward are the **contents of the eProvider iframe**, which is where
the content scripts do their work, not the surrounding portal shell.

## What was removed or changed

- **No patient data.** The pages were saved before any patient information was
  entered; search-result rows were already redacted to `PATIENT NAME` /
  `INVOICE NUMBER`.
- Provider details were replaced with fictional values: `ALEX SAMPLE`,
  `100 EXAMPLE ST UNIT 1`, postal code `A1A 1A1`, WSIB provider/location ID
  `100000001`, service-location code `1000001`. Form IDs were renumbered.
- Scripts were already stripped by the browser when saving. Fonts, tracking and
  other external resources were dropped. Stylesheets and small images are
  local (`css/`, `img/`), so nothing is fetched from the portal when a page is
  opened.
- Portal JavaScript is **not** included, so behaviour it provides (for example
  filling the province list after a country is chosen) is not present.

## Re-capturing after the portal changes

1. In Chrome, open each page *without entering patient data* and save it as
   **Webpage, Single File** (`.mhtml`).
2. Copy `scripts/fixture-replacements.example.json` to
   `scripts/fixture-replacements.local.json` (git-ignored) and fill in your
   real values to replace.
3. Run:
   `python3 scripts/build-portal-fixtures.py <folder-of-mhtml> test/fixtures/portal --map scripts/fixture-replacements.local.json`
   It exits with an error if any "forbidden" value survives.
4. Review the diff, then run `npm test`. Selector tests show which features
   the portal change broke.

## `regions.json`

The portal's own country list and its Canadian and US province/state lists
(from the `provincesList` script and the country `<select>` on the form
pages; Form 8 and FAF use the same lists and the same script). Public reference data, no personal information. The tests use it to
check that the side panel offers the portal's codes, and to stand in for the
portal's `triggerProvinceChange` script, which the saved pages do not run.
