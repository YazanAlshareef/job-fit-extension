# Job Fit Checker

![CI](https://github.com/YazanAlshareef/job-fit-extension/actions/workflows/ci.yml/badge.svg)

Job Fit Checker is a Chrome extension that compares the job posting on your screen with a profile you saved, and shows a fit score from 0 to 10 with matched skills and gaps.

I wanted a fast way to check a posting against my own skills while I read it. It is also a small project for practising Chrome Manifest V3, one LLM call and offline tests.

![The result panel on a made-up job page, in mock mode](docs/result-panel.png)

*A real screenshot from my test run. The page is the synthetic sample in `sample/`, and the panel is in mock mode, so no AI model was called.*

## Quick start

```bash
git clone https://github.com/YazanAlshareef/job-fit-extension.git
cd job-fit-extension
npm test
python -m http.server 8765 --directory sample
```

Then open `chrome://extensions`, turn on Developer mode and click **Load unpacked** on this folder. Open the extension's Options, save a profile, visit `http://localhost:8765/sample-job.html` and press **Alt+Shift+F**. Without an API key it runs in mock mode: a keyword match, no network.

The options page looks like this:

![The options page](docs/options-page.png)

## How the data moves

```mermaid
flowchart LR
  A[Alt+Shift+F or icon click] --> B[Service worker]
  B -->|executeScript| C[Visible page text]
  S[(chrome.storage.local<br/>profile and key)] --> B
  C --> B
  B -->|no key| M[Mock keyword match]
  B -->|key set| G[Gemini API]
  G --> P[Parse and check JSON]
  M --> R[Result panel on the page]
  P --> R
```

Only the Gemini step leaves your machine, and only when a key is set.

## What broke and how I fixed it

- `node --test test/` failed with MODULE_NOT_FOUND on Node 24. I pass a glob now: `test/*.test.js`.
- My first shortcut test showed nothing. An OS-level key press had gone to another window. I now send the key event to the test tab through the Chrome DevTools Protocol.
- `sample-job.html` as a `file://` page needs the "Allow access to file URLs" switch, so I serve it from `http://localhost`.
- The brief asked for `activeTab` and `storage` only. Chrome also needs `scripting` to read page text.
- A reviewer pass found two weak spots. An empty Gemini reply gave a vague message, so it now names the block reason. And "R&D" counted as the skill R in mock mode. Each has a test.

## Diagrams

- [Components](docs/diagrams/components.md): files and what they talk to.
- [Check a job page](docs/diagrams/check-fit-sequence.md): shortcut press to result panel.
- [Gemini call](docs/diagrams/gemini-call-sequence.md): request, error cases and reply parsing.

## Permissions

| Permission | Why |
|---|---|
| `activeTab` | Temporary access to the current tab, only after you press the shortcut or click the icon. No other tabs, no always-on access. |
| `storage` | Saves your API key and profile in `chrome.storage.local` on your machine. |
| `scripting` | Needed for `chrome.scripting.executeScript`, which reads the page text and draws the panel. It gives no site access on its own and shows no install warning. |
| `host_permissions`: `https://generativelanguage.googleapis.com/*` | Lets the service worker call the Gemini API. It is the only site the extension can contact. It is not access to the pages you browse. **Untested with a live key.** I added it so the call does not depend on the API's CORS settings, but I have not run a real request. |

`scripting` and the host permission go beyond the two permissions in my original brief.

## The model name

The name lives in `src/config.js` (`MODEL`). The default is `gemini-3.5-flash-lite`. On 2026-11-15 I checked Google's docs and they list it as the stable model code, with a 1,048,576 token input limit. I have **never called it with a real key**, so it is still unverified in practice. If you get an HTTP 404, pick a current name from Google's model list and change it there. Google retires names over time.

## Privacy

Full policy: [PRIVACY.md](PRIVACY.md). Security notes: [SECURITY.md](SECURITY.md).

- Your API key and profile stay in `chrome.storage.local` in your browser. They are not bundled or committed.
- This extension does not encrypt the key, and Chrome's storage docs do not say the storage is encrypted. Treat it as readable by anyone who can read your Chrome profile on this computer. Web pages cannot read it (the extension has no content scripts). Chrome deletes it when you remove the extension. Use a key you can revoke.
- Nothing is sent until you press the shortcut. In mock mode nothing leaves your browser.
- With a key set, the page text (first 12,000 characters) and your profile (first 6,000) go to Google's Gemini API, and Google's terms apply to that data. Keep anything private out of the profile.
- No analytics, no other servers, no remote code.
- The key travels in a request header, never in the URL, and error messages do not include it.

## Limits

- **The real Gemini call was not tested with a real key.** The request format follows the Gemini docs, and the code is unit-tested against a fake `fetch`. Once I tried a fake key by hand and the panel showed HTTP 400. I kept no log, so treat that as a single observation. A request waits at most 30 seconds, then shows a timeout message.
- The score is a model's opinion about text. Job page text is untrusted, so a page could try to steer the model. The prompt says to ignore instructions inside it, and results are drawn as plain text, but the score can still be wrong.
- I confirmed the shortcut by sending a key event through the DevTools Protocol, not by pressing a physical keyboard.
- I checked the panel by reading its DOM text and by looking at the screenshots above. I did not test it against real job sites.
- The panel covers part of the page on the right side. Close it with Escape or the Close button.
- Mock mode knows 34 skills.
- Only the visible text of the top page is read, not iframes. Long pages are cut.
- Not checked: Edge, Brave, Firefox, the macOS shortcut. I did not publish it to the Chrome Web Store, on purpose.
- The sample page and company are fictional.

## Other commands

`npm run zip` builds `dist/job-fit-extension.zip` (not committed; needs `zip` on macOS and Linux, uses the built-in `tar` on Windows). `npm run icons` redraws the icons. GitHub Actions runs `npm run lint` and `npm test` on pushes to `main` and on pull requests.
