# Date keys (design)

Date: 2026-12-22. Approved by the owner in conversation. A small change.

## Why

Fill in dates without reaching for the mouse. The portal's own calendar
(bootstrap-datepicker 1.4.0) also reads some short dates wrongly, without
saying so: `6/3`, `06032026` and any letter become today, and `6/3/26` leaves
the box empty.

## What it does

- `t` / `y` in an empty box (or with the whole date selected) fill in today /
  yesterday at once.
- `+7`, `-3`: that many days from today, when leaving the box.
- `6/3`, `6/3/26`, `06032026`: the full date, when leaving the box.
- No year typed: the most recent such day in boxes that look back (service,
  accident, assessment), the next one in boxes that look forward
  (`futureDateFieldIds`).
- Date of birth: only `06031985`. No `t` / `y`, and no guess at the century.
- Anything else is left to the portal.
- The buttons stay. The "Date shortcuts" setting covers both.

## Constraint: the calendar

The calendar rewrites the box as it closes: on Tab or Enter (`keydown`) and on
a press outside it (`mousedown`). A `blur` handler is too late: the text is
already gone. So the date is completed in the capture phase, before the
calendar sees the event. A press inside the calendar completes nothing.

## Approaches

- **Chosen: extend `features/date-shortcuts.ts`,** with one listener on the
  document ahead of the calendar.
- Only `t` and `y`: simpler, but `6/3` still turns into today.
- Replace the portal's calendar: far more to maintain, for no gain.

## Tests

Against the published bootstrap-datepicker 1.4.0, which is identical to the
portal's copy (a dev dependency; it is never in the extension).

## Not included

Changing "&" to "and" (`docs/REVIEW.md`, item 3).
