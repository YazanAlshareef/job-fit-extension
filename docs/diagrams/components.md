# Components

Which files make up the extension and what each one talks to.

```mermaid
flowchart LR
  user([User])
  subgraph ext["Extension"]
    manifest["manifest.json<br/>shortcut, permissions"]
    opt["options.html + options.js"]
    bg["src/background.js<br/>service worker"]
    core["src/core.js<br/>pure logic"]
    gem["src/gemini.js<br/>only network code"]
    cfg["src/config.js<br/>MODEL, limits"]
  end
  store[("chrome.storage.local<br/>apiKey, profile")]
  page["Job page<br/>readPageText, showPanel run here"]
  api["Gemini API<br/>generativelanguage.googleapis.com"]

  user -->|Alt+Shift+F or icon click| bg
  user -->|saves key and profile| opt
  manifest -.->|declares| bg
  opt --> store
  bg -->|reads| store
  bg -->|executeScript| page
  bg -->|no key: mockAnalyze| core
  bg -->|key set: analyzeWithGemini| gem
  gem --> core
  gem --> cfg
  bg --> cfg
  gem -->|HTTPS POST| api
```

Sources: [manifest.json](../../manifest.json), [src/background.js](../../src/background.js), [src/core.js](../../src/core.js), [src/gemini.js](../../src/gemini.js), [src/config.js](../../src/config.js), [options.js](../../options.js), [options.html](../../options.html).
