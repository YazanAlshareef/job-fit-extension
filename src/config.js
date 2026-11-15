// Settings in one place. Change MODEL here when Google retires a model name.
// The Gemini docs list this name as the stable model code (checked 2026-11-15).
// UNVERIFIED: it has never been called with a real key from this extension.
// If the panel shows an HTTP 404 error, check the current model list and change it here.
export const MODEL = "gemini-3.5-flash-lite";
export const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
// Stop waiting for Gemini after this long.
export const TIMEOUT_MS = 30000;
// Job pages can be huge. Cut the text so the request stays small and cheap.
export const MAX_JOB_CHARS = 12000;
export const MAX_PROFILE_CHARS = 6000;
