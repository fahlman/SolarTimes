# Solar Times

Interactive SVG chart of sunrise, solar noon, and sunset for your browser-provided coordinates. Until you allow location access, the page shows no chart, times or download.
Choose dates from 2007–2100, any browser-supported IANA time zone, and one of three daylight saving policies for comparison.
Solar times are calculated in the browser using NOAA/Meeus equations, without a daily data file or runtime dependencies.

## Run locally

Serve it (browsers share location with `localhost` and HTTPS pages):

```sh
python3 -m http.server 8765 --directory dist
```

Then visit http://localhost:8765.

## Files

- `dist/index.html`: HTML and CSS.
- `dist/app.js`: SVG chart, controls, hover interaction, and CSV export.
- `dist/words.js`: the page's text in each language, and the choice of language.
- `dist/solar.js`: astronomical calculations.
- `dist/zones.js`: browser time zone rules, offset ordering, local-calendar solar events and daylight/night durations.
- `tests/worldwide.cjs`: calculation, location-controller and translation regression checks (`node tests/worldwide.cjs`).
- `.openai/hosting.json`: existing Sites identity and static hosting configuration.

[Calculation reference](https://gml.noaa.gov/grad/solcalc/calcdetails.html).
Future dates assume current time zone rules continue. Observed sunrise and sunset may vary with terrain and atmospheric conditions.

The page is live at <https://ryan.fahlsing.com/solar-times>, as a copy of the `dist/` files in [fahlman/ryan.fahlsing.com](https://github.com/fahlman/ryan.fahlsing.com/tree/main/public/solar-times). A change here reaches it only when that copy is updated.

## Location and time zones

The page initially requests geolocation with “Use my location” checked. Coordinates remain in memory in the browser and are not uploaded or persisted. While location is unanswered, refused, unavailable or unchecked, the page asks for it and shows no results; there is no stand-in location. A browser may require interacting with the checkbox before showing its permission prompt.

The initial time zone comes from `Intl.DateTimeFormat().resolvedOptions().timeZone`; it is the device setting, not a geographic lookup. If the browser reports no time zone, or one it can't use, the page uses UTC and says so. The comparison menu includes all `Intl.supportedValuesOf('timeZone')` identifiers plus fixed offsets UTC−12 through UTC+14, sorted by current offset then name. Modern browsers with `Intl.supportedValuesOf` are required. Browser time zone data may differ in freshness, and future legal changes cannot be predicted.

## Languages

The page follows the browser's preferred languages: English, German, Spanish, French, Italian, Japanese, Korean, Dutch, Brazilian Portuguese, Russian, and Simplified and Traditional Chinese. It uses the first one it has, or English. Dates, coordinates and 12-hour times follow the reader's region, always in the Gregorian calendar, and the CSV file uses the same language. Time zone names and the message shown without JavaScript stay in English. The translations are machine-written and haven't been checked by native speakers.

The page is written in English, in `index.html` and `app.js`; `words.js` lists each string's translations. The regression check fails if a string lacks a language or an entry is no longer used.

## Actual and Comparison

Actual is fixed to the browser-reported time zone, or UTC if the browser has none the page can use, and always applies its rules at each event instant; it is drawn as solid yellow/blue/red lines for sunrise, solar noon and sunset. The disabled Actual daylight saving indicator shows whether daylight time is active on the selected date. Intl exposes offsets rather than authoritative daylight saving flags, so an unusual legal offset change may be classified as seasonal.

Comparison uses a selectable time zone and one of three policies, drawn as dashed lines in the same colors: seasonal daylight saving (the zone's own rules), permanent standard time (the lower nearby seasonal offset), or permanent daylight saving time (one hour ahead of standard). It starts matching the Actual zone with seasonal rules, and its settings persist while navigating dates. Both sets describe the same solar events, anchored to the Actual zone's calendar date; a previous or following comparison date is labeled explicitly.

Each section also shows daylight before noon, daylight after noon and night for the selected date, measured midnight to midnight on that section's clock and split at 12:00. Polar dates can have no sunrise or sunset; these appear as gaps and —.

Controls: previous/next day, Today and Clear (Clear leaves no date selected), a 24-hour clock by default with an optional 12-hour display, and arrow/Home/End keys on the chart. Hover shows both values and their offset difference without selecting a date. “Download all days (CSV)” exports both sections for the chart year.
