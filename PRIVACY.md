# Privacy policy

Job Fit Checker runs in your browser. It has no server and no analytics, and it does not track you.

**What it reads.** Only the visible text of the tab you are on, and only when you press Alt+Shift+F or click the toolbar icon (Chrome's `activeTab` permission). It never reads pages in the background.

**What it stores.** Your profile text and your Gemini API key, in `chrome.storage.local` on your computer. The key is not encrypted. Removing the extension deletes both.

**What leaves your computer.** Nothing, unless you save an API key. With a key, each check sends the first 12,000 characters of the page text and the first 6,000 characters of your profile to Google's Gemini API (`generativelanguage.googleapis.com`). Google handles that data under its own terms. Without a key, the extension runs a local keyword match and makes no network request.

**What it does not do.** No data goes to the author or to any other third party. Nothing is sold or shared. Do not put sensitive personal data in your profile.

**Your control.** Clear the key and profile in the extension options, or remove the extension.

**Contact.** Open an issue at https://github.com/YazanAlshareef/job-fit-extension/issues.
