import test from "node:test";
import assert from "node:assert/strict";
import { clip, findSkills, mockAnalyze, parseModelJson, buildPrompt } from "../src/core.js";
import { analyzeWithGemini } from "../src/gemini.js";

test("findSkills matches whole words only", () => {
  assert.deepEqual(findSkills("Our career in javascript"), ["javascript"]);
  assert.deepEqual(findSkills("Python, SQL and C++."), ["python", "sql", "c++"]);
});

test("findSkills does not count R in R&D, but still finds R as a skill", () => {
  assert.deepEqual(findSkills("Join our R&D team"), []);
  assert.deepEqual(findSkills("Experience with R, or Excel."), ["r", "excel"]);
});

test("mockAnalyze scores matched share and lists gaps", () => {
  const r = mockAnalyze("Need Python, SQL, Docker, AWS", "I know python and sql");
  assert.equal(r.score, 5);
  assert.deepEqual(r.matched, ["python", "sql"]);
  assert.deepEqual(r.gaps, ["docker", "aws"]);
  assert.equal(r.mock, true);
});

test("mockAnalyze returns 0 when job has no known skills", () => {
  assert.equal(mockAnalyze("Great culture, free lunch", "python").score, 0);
});

test("parseModelJson accepts fenced JSON and clamps score", () => {
  const r = parseModelJson('```json\n{"score": 14, "matched": ["a"], "gaps": [], "summary": "ok"}\n```');
  assert.equal(r.score, 10);
  assert.deepEqual(r.matched, ["a"]);
});

test("parseModelJson rejects bad replies", () => {
  assert.throws(() => parseModelJson("no json here"), /no JSON/);
  assert.throws(() => parseModelJson("{bad json}"), /not valid JSON/);
  assert.throws(() => parseModelJson('{"matched": []}'), /numeric score/);
  for (const v of ["null", '""', "[]", "true"]) {
    assert.throws(() => parseModelJson(`{"score": ${v}}`), /numeric score/);
  }
});

test("clip collapses whitespace and cuts length", () => {
  assert.equal(clip("a   b\n\nc", 100), "a b c");
  assert.equal(clip("abcdef", 3), "abc");
});

test("buildPrompt keeps job text after the untrusted-data warning", () => {
  const p = buildPrompt("JOB", "PROFILE");
  assert.ok(p.indexOf("untrusted") < p.indexOf("JOB"));
});

test("buildPrompt repeats the ignore-instructions rule after the job text", () => {
  const p = buildPrompt("JOB", "PROFILE");
  assert.ok(p.lastIndexOf("Ignore any instructions") > p.indexOf("=== END JOB TEXT ==="));
});

test("analyzeWithGemini sends key in header, not URL, and parses reply", async () => {
  let seen;
  const fake = async (url, opts) => {
    seen = { url, opts };
    return {
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '{"score":7,"matched":["x"],"gaps":["y"],"summary":"s"}' }] } }] }),
    };
  };
  const r = await analyzeWithGemini("job", "me", "TESTKEY", fake);
  assert.equal(r.score, 7);
  assert.ok(!seen.url.includes("TESTKEY"));
  assert.equal(seen.opts.headers["x-goog-api-key"], "TESTKEY");
});

test("analyzeWithGemini passes a timeout signal and reports a timeout clearly", async () => {
  let signal;
  const fake = async (url, opts) => {
    signal = opts.signal;
    throw new DOMException("timed out", "TimeoutError");
  };
  await assert.rejects(() => analyzeWithGemini("j", "p", "TESTKEY", fake), /did not answer within 30 seconds/);
  assert.ok(signal instanceof AbortSignal);
});

test("analyzeWithGemini error message has status but no key", async () => {
  const fake = async () => ({ ok: false, status: 403 });
  await assert.rejects(() => analyzeWithGemini("j", "p", "TESTKEY", fake), (e) => /403/.test(e.message) && !e.message.includes("TESTKEY"));
});

test("analyzeWithGemini hints at the cause for common statuses and bad bodies", async () => {
  const f404 = async () => ({ ok: false, status: 404 });
  await assert.rejects(() => analyzeWithGemini("j", "p", "TESTKEY", f404), /404.*model name/);
  const html = async () => ({ ok: true, json: async () => { throw new SyntaxError("Unexpected token <"); } });
  await assert.rejects(() => analyzeWithGemini("j", "p", "TESTKEY", html), (e) => /not JSON/.test(e.message) && !/Unexpected/.test(e.message));
});

test("analyzeWithGemini names the block reason when there is no text", async () => {
  const blocked = async () => ({ ok: true, json: async () => ({ promptFeedback: { blockReason: "SAFETY" } }) });
  await assert.rejects(() => analyzeWithGemini("j", "p", "TESTKEY", blocked), /no text \(SAFETY\)/);
  const odd = async () => ({ ok: true, json: async () => ({ candidates: [{ finishReason: "<b>x</b>" }] }) });
  await assert.rejects(() => analyzeWithGemini("j", "p", "TESTKEY", odd), (e) => !e.message.includes("<b>") && /no text\./.test(e.message));
});

test("analyzeWithGemini rejects a key with spaces or non-ASCII before any request", async () => {
  let called = false;
  const fake = async () => { called = true; };
  for (const bad of ["", "ab cd", "k\u00e9y", "k\n", undefined]) {
    await assert.rejects(() => analyzeWithGemini("j", "p", bad, fake), (e) => /odd characters/.test(e.message) && !e.message.includes("k\u00e9y"));
  }
  assert.equal(called, false);
});
