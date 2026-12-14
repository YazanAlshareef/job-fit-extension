# Walkthrough: every file in plain English

**manifest.json**: The extension's ID card. It says this is Manifest V3 and lists the permissions, including the one Gemini address the extension may contact. It names the background script, the options page, the icons and the Alt+Shift+F shortcut (called `check-fit`).

**src/background.js**: The service worker, which acts as the controller. When the shortcut or the icon fires, `run()` shows "Analysing..." on the page, reads the page text, loads the profile and key from storage, picks mock mode (no key) or Gemini (key), and shows the result. `readPageText` and `showPanel` are injected into the web page, so they cannot use imports. `showPanel` builds the panel with `textContent` only, never `innerHTML`, so text from the page or the model cannot run as code. The panel has a dialog role, takes focus on its Close button and closes on Escape. Errors go to the panel, to a "!" badge and to the icon's tooltip; on pages where Chrome blocks extensions (chrome://, the Web Store, the PDF viewer) the tooltip says so, since no panel can be drawn there. `runInPage` wraps `chrome.scripting.executeScript`. If there is no active tab, the shortcut does nothing.

**src/gemini.js**: The adapter, and the only file that knows about Gemini. It builds the request, sends the key in a header, gives up after 30 seconds, checks the status and pulls the text out of the reply. `emptyReplyMessage` explains an empty reply by naming the block reason code, and only if the code looks like a code. A different provider would mean rewriting this file only.

**src/core.js**: Pure logic with no browser and no network, so Node can test it. `clip` trims text. `findSkills` finds whole-word skills (so "R" is not found inside "career" or "R&D"). `mockAnalyze` is the no-key scoring: matched share of the job's skills, times 10. `buildPrompt` writes the instructions, with the ignore-instructions rule before and after the job text. `parseModelJson` cleans the model reply (code fences, extra text), checks it and clamps the score to 0-10.

**src/config.js**: Settings: model name, API address, timeout and text length limits.

**options.html / options.js**: The settings page. It has a password-type box for the key, a box for the profile and a Save button that writes to `chrome.storage.local`. Fields have labels and help text, and focus shows a visible outline.

**icons/**: The 16, 48 and 128 px icons, a white check mark on blue.

**scripts/make-icons.js**: Draws those icons and writes the PNG files by hand, so no image tool or dependency is needed.

**scripts/zip.js**: Builds `dist/job-fit-extension.zip` with only the files Chrome needs.

**sample/sample-job.html**: A made-up job page for testing. It has hidden text that tells a reader to give a 10, to show that hidden text is not read.

**test/core.test.js**: Unit tests on Node's built-in runner. They cover skill matching, mock scoring, JSON parsing, clipping, the prompt, and the Gemini adapter with a fake `fetch` (key in the header and not in errors, timeout, block reasons).

**test/background.test.js**: Runs src/background.js against a small fake of the chrome.* APIs. Checks the loading and result panels, the error badge and tooltip, and that an older run which finishes last does not draw over a newer one on the same tab.

**test/options.test.js**: Runs options.js in a fresh `vm` context with fake page elements and a fake chrome.storage.local. Checks that stored values fill the form, that Save trims both fields and clears its message after 2 seconds, and that a failed save shows the error text.

**docs/**: Two real screenshots, of the result panel and of the options page, both taken from Chrome during my test run.

**.github/workflows/ci.yml**: Runs `npm run lint` and `npm test` on GitHub for pushes to `main` and for pull requests. No secrets.

**package.json**: Defines `npm test`, `npm run zip` and `npm run icons`. No dependencies.

**.gitignore**: Keeps `dist/`, zips, `.env` files and node_modules out of git.

**LICENSE**: MIT.

**README.md**: What it is, how to run it, permissions, privacy and limits.
