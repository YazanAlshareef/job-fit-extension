# Security

Report a vulnerability by opening a private security advisory on this repository (Security tab), or an issue that does not include exploit details.

Design choices: no content scripts; page access only through `activeTab` on a user action; results drawn with `textContent` inside a closed shadow root; strict extension CSP; the API key is sent in a header only to `generativelanguage.googleapis.com`. See [PRIVACY.md](PRIVACY.md).
