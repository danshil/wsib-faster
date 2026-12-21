# Employer address suggestions: design

Approved by the owner on 2026-12-21 ("build the employer-only version").
It stays on the `location-autocomplete` branch, off `main`, for now.

## Why

Typing addresses is slow. The first version put Google's own search box on
the page, so patients' home addresses went to Google as they were typed, and
Google's code ran inside the patient's form.

## What it does

- **Employer address (FAF, page 1):** suggestions under the portal's own
  address box. Off until the user turns it on and adds their own Google
  Places API key.
- **Patient address (Form 8 and FAF, page 1):** a Canadian postal code sets
  the province, worked out in the browser. Nothing is sent.

## Rules

- Only text typed in the employer's address box is sent, after three
  characters and a short pause, plus the id of the suggestion chosen. No
  patient field is ever read for a request.
- No Google code in the extension or the page. The background calls the
  Places API (New) and returns plain text.
- The key is kept in `chrome.storage`, is sent only to Google, in a header,
  and is left out of backups.
- Choosing a suggestion replaces the whole address. A part Google does not
  have is emptied and named in a message, so no old value stays behind.
- Text over a box's limit goes in whole, with a message until it is
  shortened. It is never cut.
- The province follows the postal code only when it is empty, Ontario (our
  default) or one this feature set. A province the user chose stays.
- Typed text and addresses are never logged.

## Approaches

1. **Google's widget in the page** (first version): sends patient addresses
   and runs Google's code in the form. The Chrome Web Store does not allow
   remotely hosted code. Dropped.
2. **Places API from the background** (chosen): no outside code, and one
   place decides what is sent.
3. **Canada Post AddressComplete:** the same shape, but paid per lookup.
   Could replace the service in `entrypoints/background/places.ts`.

## Parts

| File                                    | Job                                                                  |
| --------------------------------------- | -------------------------------------------------------------------- |
| `shared/address.ts`                     | Message types, Google's parts to an address, postal code to province |
| `entrypoints/background/places.ts`      | The two requests to Google                                           |
| `features/employer-address.ts`          | The suggestion list and filling the form                             |
| `features/province-from-postal-code.ts` | The patient's province                                               |
| `components/AddressSuggestions.tsx`     | The API key on the settings page                                     |
