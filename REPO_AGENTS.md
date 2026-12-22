# Project instructions

## Approved purpose and scope

Ryan requested a new local repository under ~/Developer containing the existing web chart files. Product: Solar Times. Repository/project: SolarTimes. Type: static browser web tool, not a native Mac app. Modules/targets: no compiler modules or native targets; dist/app.js owns the interface, dist/solar.js owns solar calculations, dist/zones.js owns time zone conversion, dist/words.js owns the translations and the choice of language, and dist/index.html owns markup and styles. The interface depends on SolarMath; calculations do not depend on the interface.

No external runtime dependencies, package manager, build step, signing, entitlements, or durable application data storage. Swift/Xcode settings do not apply. CSV is an optional generated export, never an input.

## Commands

- Tools: Node.js is `$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node`, which isn't on the command path, so use that full path for `node` below. The ChatGPT app installs it for Codex: if it's missing, open that app, start a Codex task, and check the path again. The preview's `python3` is `/usr/bin/python3`, which runs the copy in Xcode; if it fails, check that Xcode is installed and selected (`xcode-select -p`).
- Build: none; serve dist directly.
- Preview: `python3 -m http.server 8765 --directory dist`.
- Syntax checks (requires Node.js): `node --check dist/app.js`, `node --check dist/solar.js`, `node --check dist/words.js` and `node --check dist/zones.js`.
- Manual check: run the preview and open it on localhost; verify that nothing is shown before location is allowed, the chart, hover times, dates across years including leap day, the worldwide menu, geolocation success/denial/cancellation, local date boundaries, polar gaps, and a language other than English, including the footer's link.
- Regression check: `node tests/worldwide.cjs`.
- Release: the project tags no releases. The page is live at https://ryan.fahlsing.com/solar-times, as a hand-made copy of the `dist/` files in `public/solar-times/` of `fahlman/ryan.fahlsing.com`. To refresh it, copy the five files from this repository's `main`, put `/solar-times/` in front of the four script paths in the copied `index.html`, and open a pull request there, following that repository's `REPO_AGENTS.md`. Merging that pull request publishes the page, so it needs Ryan's approval. Merging here publishes nothing. Existing Sites identity is retained in .openai/hosting.json for provenance; use the Sites workflow only when publication is requested.

## Bootstrap status

Project source is an existing finished static site, imported unchanged after the bootstrap commit. The GitHub repository is public; it has no CI. Ryan's chat request is the project record. Current approved task: request browser geolocation by default, use the device time zone, and support a worldwide menu sorted UTC−12 to UTC+14. Current approved extension: fixed browser settings/solid actual lines and adjustable comparison settings/dashed lines for the same event instants, with two matching readout sections. Current approved change: the product is named Solar Times and shows results only for an allowed browser location, with no stand-in place.

## Ryan's decisions about history and review

Recorded 2026-12-16, relayed by the cross-project manager session. Ryan's words, exactly:

- "Delete history. I don't care."
- "no back up necessary."
- "SolarTimes is not some corporate product that needs for which we need to know every change in case a vulnerability is discovered by an ethical hacker."

On that basis the repository history was rewritten to remove the old place name, with no backup and no Codex review of the rewrite.

## Public repository

Made public at Ryan's direction on 2026-12-16 after the history was reduced to one clean saved version. Ryan's word, as relayed by the cross-project manager session: "make the repo public"; he then confirmed by button "Yes, make it public", and, after an older version was found to still hold his hometown's map coordinates, "Yes, one clean version". The one saved version carries his name and GitHub's no-reply email address (he chose "Yes, recreate the repo" to replace the earlier version that showed his own address), the license is MIT (Ryan's button answer "Yes, MIT (Recommended)", 2026-12-17, relayed by the cross-project manager session), and `.openai/hosting.json` holds an old hosting ID. The files and the whole history were checked for secrets, private paths and any hometown reference (name, coordinates, record link) before the change; none were found. Protection follows the shared rules: secret scanning with push protection, Dependabot alerts and security updates, private vulnerability reporting, approval before workflows run for outside contributors, automatic deletion of merged branches, and a ruleset that blocks deleting or force-pushing `main`. The project tags no releases, so it has no tag ruleset.
