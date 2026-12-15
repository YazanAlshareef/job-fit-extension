// The only file that talks to Gemini. Swap providers by replacing this file.
import { MODEL, API_BASE, MAX_JOB_CHARS, MAX_PROFILE_CHARS, TIMEOUT_MS } from "./config.js";
import { buildPrompt, clip, parseModelJson } from "./core.js";

// Says why there is no text. Only the reason code is shown, and only if it looks like one
// (capital letters and underscores), so odd reply content never reaches the panel.
export function emptyReplyMessage(data) {
  const reason = data?.promptFeedback?.blockReason ?? data?.candidates?.[0]?.finishReason;
  const code = /^[A-Z_]{1,40}$/.test(reason ?? "") ? ` (${reason})` : "";
  return `Gemini returned no text${code}. The request may have been blocked.`;
}

const HINTS = {
  400: "check the API key",
  403: "check the API key and region",
  404: "check the model name in src/config.js",
  429: "rate limit, wait and try again",
};

export async function analyzeWithGemini(jobText, profile, apiKey, fetchFn = fetch) {
  // Header values must be printable ASCII. Anything else makes fetch throw, so say so plainly.
  if (!/^[\x21-\x7E]+$/.test(apiKey ?? "")) {
    throw new Error("The API key has spaces or odd characters. Paste it again in the options.");
  }
  const prompt = buildPrompt(clip(jobText, MAX_JOB_CHARS), clip(profile, MAX_PROFILE_CHARS));
  try {
    // Key goes in a header, not the URL, so it does not end up in logs or history.
    const res = await fetchFn(`${API_BASE}/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
      }),
      // The signal also covers reading the reply body below.
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      // Status only. The response body is not echoed, to avoid leaking anything odd.
      const hint = HINTS[res.status] ? `: ${HINTS[res.status]}` : "";
      throw new Error(`Gemini request failed (HTTP ${res.status}${hint})`);
    }
    let data;
    try {
      data = await res.json();
    } catch {
      throw new Error("Gemini returned a reply that is not JSON.");
    }
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("");
    if (!text) throw new Error(emptyReplyMessage(data));
    return parseModelJson(text);
  } catch (e) {
    if (e?.name === "TimeoutError") {
      throw new Error(`Gemini did not answer within ${TIMEOUT_MS / 1000} seconds. Try again.`);
    }
    throw e;
  }
}
