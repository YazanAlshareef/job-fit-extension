# Improvement log

## 2026-11-15, cycle 1

Baseline: 13 tests pass (`npm test`, covering src/core.js and src/gemini.js). No linter or type checker is configured.

### Done this cycle (branches awaiting review, not merged)

| Item | Branch | Commit | Result |
|---|---|---|---|
| A null, empty or boolean score was shown as a real score, for example 0 (src/core.js:70-71). Bug fix, behaviour change: those replies now show an error. | fix/score-validation | 4389475 | Review passed |
| Saving options had no error handling and showed nothing on failure (options.js:8-12). Bug fix, behaviour change: a failed save shows an error, and the profile is trimmed. | fix/options-save-errors | 3262c6f | Review passed |
| A non-JSON reply or a bad HTTP status gave a raw parser message or a bare status number (src/gemini.js:136-148). Bug fix, behaviour change: error text is clearer and gives a hint per status. The key and the response body are still not echoed. | fix/gemini-errors | e69d04b | Review passed |

Each branch was reviewed on its own and passed. Each holds one commit on top of main. Per-branch test counts are not recorded here.

### Known nit

The 404 hint says "config.js", but the file is src/config.js. Not fixed this round.

### Not verified

- The live Gemini path was not run. The new error handling is checked against the code and tests, not against the real service.
- The options page and result panel changes were not checked in a browser.

### Backlog, re-ranked

1. On restricted pages (chrome://, the Web Store, the PDF viewer) the user only sees a "!" badge with no reason (src/background.js:65, :75-83). Effort S, risk low. Changes behaviour.
2. Background and options code have no tests (test/core.test.js:3-4, src/background.js:63-85). Needs a small chrome stub or a testable run(). Effort M, risk low.
3. Two quick runs on one tab can race, and the slower one overwrites the newer panel (src/background.js:63-74, :92-97). Effort S, risk low. Changes behaviour.
4. No lint or type check and no `engines` field, although CI pins Node 24 (package.json, .github/workflows/ci.yml:17-19). Adding eslint adds a dependency, so this is the owner's call. Effort M, risk low.
5. The API key sits in plain text in chrome.storage.local, and the docs do not say who can read it (options.js:9, options.html:21-22, README.md Privacy section). Documentation only. Effort S, risk low.

### Lessons

- Three fixes in three different files (src/core.js, options.js, src/gemini.js) kept the branches independent.
- The README says the live Gemini path is untested. That is still true after this round, and the error-handling work leans on it.
- Number(null), Number("") and Number([]) all give 0, which is why the old check passed them.

### Diagrams

Component and sequence diagrams are in `docs/diagrams/` (components.md, check-fit-sequence.md, gemini-call-sequence.md). They live on the `docs/diagrams` branch, not on main.

### Status

All branches are local. Nothing is pushed or merged. They wait for the owner's approval.

## 2026-12-13 status

The three cycle 1 branches are merged on main (merge commits bd5fad9 score validation, 0baf9b2 options save errors, 4fc5a3e Gemini errors), and the diagrams are on main in `docs/diagrams/`. The "nothing is pushed or merged" status and the diagrams note above are out of date.

| Item | Status |
|---|---|
| Known nit: 404 hint said config.js | Done in #6: it says src/config.js |
| 1. Restricted pages show only a "!" badge | Done in #7: the icon tooltip gives the error, and says when Chrome blocked the panel on that page |
| 2. Background and options code have no tests | Done in #5, #7 and test/options.test.js: background.js runs against a fake of chrome.* (7 tests); options.js runs in a `vm` context with fake elements and storage (4 tests) |
| 3. Two quick runs on one tab race | Done in #5: an older run that finishes last draws nothing and leaves the badge alone |
| 4. No lint, no `engines` field | Partly done in #4: `npm run lint` runs `node --check` on every tracked JS file in CI. No eslint and no `engines` field (owner's call) |
| 5. API key storage not documented | Done in #6: README Privacy and the options help text say the key is not encrypted |

Other merged work: #1 tests that every file the manifest names exists and is packed; #2 `npm run zip` makes a real zip on macOS and Linux; #3 CI actions on Node 24 versions.

Tests now: 25 (`npm test`). Still not run: the live Gemini path, and any of this in a real Chrome.

