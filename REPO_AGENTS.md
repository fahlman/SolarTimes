# Project instructions

## Purpose

Solar Times shows sunrise, solar noon and sunset for the person's own location, over a year, in their time zone and one to compare with. It's a static page for current web browsers, not a native Mac app. Owner: Ryan. The product is Solar Times; the repository and project are SolarTimes. `README.md` describes how the page behaves.

What Ryan approved, with his chat requests as the project record:

- A local repository under `~/Developer` holding the existing finished web chart, imported unchanged after the bootstrap commit.
- The browser's location by default, the device's time zone, and a worldwide menu sorted UTC−12 to UTC+14.
- Fixed browser settings as solid actual lines and adjustable comparison settings as dashed lines, for the same event instants, with two matching readout sections.
- The name Solar Times, and results only for an allowed browser location, with no stand-in place.

## Toolchain

Plain HTML, CSS and JavaScript that the browser runs as written. No compiler, build step, package manager, signing or entitlements. Node.js runs the checks; no version is pinned. Swift and Xcode settings don't apply.

## Commands

`node` below means the full path under [Tools](#tools).

- Build: none; serve dist directly.
- Preview: `python3 -m http.server 8765 --directory dist`.
- Syntax checks (requires Node.js): `node --check dist/app.js`, `node --check dist/solar.js`, `node --check dist/words.js` and `node --check dist/zones.js`.
- Manual check: run the preview and open it on localhost; verify that nothing is shown before location is allowed, the chart, hover times, dates across years including leap day, the worldwide menu, geolocation success/denial/cancellation, local date boundaries, polar gaps, and a language other than English, including the footer's link.
- Regression check: `node tests/worldwide.cjs`.

## Checks

Which checks each kind of change needs, under the shared `AGENTS.md` §4. A change of more than one kind needs the checks for each. The manual check is the one under [Commands](#commands): do only the parts the change could affect.

| Change | Checks |
| --- | --- |
| **Documents:** `README.md`, this file, `LICENSE` | No script checks these. Read the changed text against the code, command or setting it describes, and check that changed links work |
| **Settings and toolchain:** Node.js or its path | `node --check dist/app.js`, `node --check dist/solar.js`, `node --check dist/words.js`, `node --check dist/zones.js` and `node tests/worldwide.cjs`, with the new Node.js |
| **Settings and toolchain:** the preview's `python3` | `python3 -m http.server 8765 --directory dist`, and the page opens |
| **Settings and toolchain:** `.gitignore`, `.openai/hosting.json` | No script checks these, and the page doesn't use them. Read the change |
| **Source:** `dist/solar.js`, `dist/zones.js` | `node --check` on each file changed, `node tests/worldwide.cjs`, and the manual check |
| **Source:** `tests/worldwide.cjs` | `node tests/worldwide.cjs` |
| **Interface:** `dist/app.js`, `dist/words.js` | `node --check` on each file changed, `node tests/worldwide.cjs`, and the manual check |
| **Interface:** `dist/index.html` | `node tests/worldwide.cjs`, which reads the page's markup and compares its text with the translations, and the manual check |
| **Release** | This repository has no release check of its own. The website copy is a change to `fahlman/ryan.fahlsing.com` and needs that repository's checks. [Releases](#releases) says who approves it |

**What runs automatically:** none of these. The repository has no GitHub workflows and no commit or push hooks. GitHub's own secret scanning checks each push.

## Modules

- `dist/index.html` owns markup and styles.
- `dist/app.js` owns the interface. It depends on `dist/words.js` and `dist/zones.js`.
- `dist/words.js` owns the translations and the choice of language. It depends on none of the others.
- `dist/zones.js` owns time zone conversion, each year's events by local date, and the daylight and night totals. It depends on `dist/solar.js`.
- `dist/solar.js` owns solar calculations and depends on neither.

No packages or external runtime dependencies. The page stores no data. CSV is an optional generated export, never an input.

## Tools

- Node.js is `$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node`, which isn't on the command path. The ChatGPT app installs it for Codex: if it's missing, open that app, start a Codex task, and check the path again.
- The preview's `python3` is `/usr/bin/python3`, which runs the copy in Xcode. If it fails, check that Xcode is installed and selected (`xcode-select -p`).

## Releases

- **Approval.** No release process is approved. Each publication needs Ryan's own approval.
- **Website copy.** The page is live at https://ryan.fahlsing.com/solar-times, as a hand-made copy of the `dist/` files in `public/solar-times/` of `fahlman/ryan.fahlsing.com`. To refresh it, copy the five files from this repository's `main`, put `/solar-times/` in front of the four script paths in the copied `index.html`, and open a pull request there, following that repository's `REPO_AGENTS.md`. Merging that pull request publishes the page. This path has no switch here.
- **Sites.** The existing Sites identity is kept in `.openai/hosting.json` for provenance. Use the Sites workflow only when publication is requested. This path has no switch here.
- Merging here publishes nothing. The project tags no releases, so it has no tag style.

## Project rules

### Ryan's decisions about history and review

Recorded 2026-12-16, relayed by the cross-project manager session. Ryan's words, exactly:

- "Delete history. I don't care."
- "no back up necessary."
- "SolarTimes is not some corporate product that needs for which we need to know every change in case a vulnerability is discovered by an ethical hacker."

On that basis the repository history was rewritten to remove the old place name, with no backup and no Codex review of the rewrite.

### Public repository

Made public at Ryan's direction on 2026-12-16 after the history was reduced to one clean saved version. Ryan's word, as relayed by the cross-project manager session: "make the repo public"; he then confirmed by button "Yes, make it public", and, after an older version was found to still hold his hometown's map coordinates, "Yes, one clean version". The one saved version carries his name and GitHub's no-reply email address (he chose "Yes, recreate the repo" to replace the earlier version that showed his own address), the license is MIT (Ryan's button answer "Yes, MIT (Recommended)", 2026-12-17, relayed by the cross-project manager session), and `.openai/hosting.json` holds an old hosting ID. The files and the whole history were checked for secrets, private paths and any hometown reference (name, coordinates, record link) before the change; none were found. Protection follows the shared rules: secret scanning with push protection, Dependabot alerts and security updates, private vulnerability reporting, approval before workflows run for outside contributors, automatic deletion of merged branches, a ruleset that blocks deleting or force-pushing `main`, and a ruleset, "Protect release tags", that blocks moving or deleting any tag. Ryan approved the tag ruleset on 2026-12-21, "Yes, add it", in the cross-project manager session.
