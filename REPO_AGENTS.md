# Project instructions

## Approved purpose and scope

Ryan requested a new local repository under ~/Developer containing the existing web chart files. Product: Solar Times. Repository/project: SolarTimes. Type: static browser web tool, not a native Mac app. Modules/targets: no compiler modules or native targets; dist/app.js owns the interface, dist/solar.js owns solar calculations, dist/zones.js owns time zone conversion, and dist/index.html owns markup and styles. The interface depends on SolarMath; calculations do not depend on the interface.

No external runtime dependencies, package manager, build step, signing, entitlements, or durable application data storage. Swift/Xcode settings do not apply. CSV is an optional generated export, never an input.

## Commands

- Build: none; serve dist directly.
- Preview: `python3 -m http.server 8765 --directory dist`.
- Syntax checks (requires Node.js): `node --check dist/app.js`, `node --check dist/solar.js` and `node --check dist/zones.js`.
- Manual check: run the preview and open it on localhost; verify that nothing is shown before location is allowed, the chart, hover times, dates across years including leap day, the worldwide menu, geolocation success/denial/cancellation, local date boundaries and polar gaps.
- Regression check: `node tests/worldwide.cjs`.
- Release: no new release or publication authorized by the local import task. Existing Sites identity is retained in .openai/hosting.json for provenance; use the Sites workflow only when publication is requested.

## Bootstrap status

Project source is an existing finished static site, imported unchanged after the bootstrap commit. A private GitHub repository exists; it has no issues or CI. Ryan's chat request is the project record. Current approved task: request browser geolocation by default, use the device time zone, and support a worldwide menu sorted UTC−12 to UTC+14. Current approved extension: fixed browser settings/solid actual lines and adjustable comparison settings/dashed lines for the same event instants, with two matching readout sections. Current approved change: the product is named Solar Times and shows results only for an allowed browser location, with no stand-in place.

## Ryan's decisions about history and review

Recorded 2026-12-16, relayed by the cross-project manager session. Ryan's words, exactly:

- "Delete history. I don't care."
- "no back up necessary."
- "SolarTimes is not some corporate product that needs for which we need to know every change in case a vulnerability is discovered by an ethical hacker."

On that basis the repository history was rewritten to remove the old place name, with no backup and no Codex review of the rewrite.

## Public repository

Made public at Ryan's direction on 2026-12-16 after the history was reduced to one clean saved version. Ryan's word, as relayed by the cross-project manager session: "make the repo public"; he then confirmed by button "Yes, make it public", and, after an older version was found to still hold his hometown's map coordinates, "Yes, one clean version". The one saved version carries his name and GitHub's no-reply email address (he chose "Yes, recreate the repo" to replace the earlier version that showed his own address), the license is MIT (Ryan's button answer "Yes, MIT (Recommended)", 2026-12-17, relayed by the cross-project manager session), and `.openai/hosting.json` holds an old hosting ID. The files and the whole history were checked for secrets, private paths and any hometown reference (name, coordinates, record link) before the change; none were found. Protection follows the shared rules: secret scanning with push protection, Dependabot alerts and security updates, private vulnerability reporting, approval before workflows run for outside contributors, automatic deletion of merged branches, and a ruleset that blocks deleting or force-pushing `main`. The project tags no releases, so it has no tag ruleset.
