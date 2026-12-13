# Check a job page

What happens from the shortcut press to the result panel, including the error path.

```mermaid
sequenceDiagram
  actor U as User
  participant BG as background.js (run)
  participant P as Job page
  participant S as chrome.storage.local
  participant C as core.js
  participant G as gemini.js

  U->>BG: Alt+Shift+F (onCommand) or icon click (onClicked)
  BG->>P: executeScript showPanel(loading)
  BG->>P: executeScript readPageText(MAX_JOB_CHARS)
  P-->>BG: visible text
  BG->>S: get apiKey, profile
  S-->>BG: apiKey, profile
  alt apiKey is set
    BG->>G: analyzeWithGemini(jobText, profile, apiKey)
    G-->>BG: result
  else no apiKey
    BG->>C: mockAnalyze(jobText, profile)
    C-->>BG: result with mock true
  end
  BG->>P: executeScript showPanel(done, result)
  BG->>BG: setBadgeText empty, setTitle default

  Note over BG,P: If any step throws (page text under 50 chars,<br/>no profile, Gemini error), run() sets badge "!",<br/>puts the message in the icon tooltip and calls showPanel(error, message).<br/>If that panel cannot be drawn (chrome:// pages, Web Store, PDF viewer),<br/>the tooltip says so.
```

Sources: [src/background.js](../../src/background.js), [src/core.js](../../src/core.js), [src/gemini.js](../../src/gemini.js).
