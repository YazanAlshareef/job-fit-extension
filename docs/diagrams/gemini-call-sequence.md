# Gemini call

How `analyzeWithGemini` builds the request and checks the reply.

```mermaid
sequenceDiagram
  participant BG as background.js
  participant G as gemini.js (analyzeWithGemini)
  participant C as core.js
  participant API as Gemini API

  BG->>G: jobText, profile, apiKey
  G->>C: clip(jobText, MAX_JOB_CHARS), clip(profile, MAX_PROFILE_CHARS)
  G->>C: buildPrompt(job, profile)
  C-->>G: prompt
  G->>API: POST MODEL:generateContent<br/>key in x-goog-api-key header, 30 s timeout
  alt response not ok
    API-->>G: HTTP error
    G-->>BG: throw "request failed (HTTP status)"
  else no text in reply
    API-->>G: empty candidates
    G-->>BG: throw emptyReplyMessage(data)
  else timeout
    G-->>BG: throw "did not answer within 30 seconds"
  else text returned
    API-->>G: JSON text
    G->>C: parseModelJson(text)
    C-->>G: score, matched, gaps, summary, mock false
    G-->>BG: result
  end
```

Sources: [src/gemini.js](../../src/gemini.js), [src/core.js](../../src/core.js), [src/config.js](../../src/config.js).
