# CalendarFT integration

## What will change
- Add the supplied calendar at `/calendarft`, keeping its existing calendar views and controls.
- Replace its Google Apps Script / browser-only notes storage with the app database. Import the supplied CSV rows as shared, read-only starting entries; signed-in contributors can add and manage their own entries.
- Show the `ฝ.ต.` calendar-year label alongside dates and times already shown in the app, using the calendar's August 2023 starting point.

## Technical details
- Add a public-readable calendar entries table with owner-scoped create, edit, and delete access; use the existing browser database client and a same-origin message bridge for the embedded HTML.
- Register `/calendarft` as a public page with its own page metadata, and expose it from the app navigation.
- Add a small test for the `ฝ.ต.` year calculation and verify the database-backed calendar flow and date labels.
