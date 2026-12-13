import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const MANIFEST = JSON.parse(readFileSync("manifest.json", "utf8"));

// A small stand-in for the chrome.* APIs that src/background.js uses. Each storage read
// waits until the test releases it, so two runs can be made to finish in any order.
const calls = [];
const pendingReads = [];
const listeners = {};
const BLOCKED_TAB = 99;
const JOB_TEXT = "We need Python and SQL for data analysis work. ".repeat(3);

globalThis.chrome = {
  scripting: {
    executeScript: async ({ target, func, args }) => {
      if (target.tabId === BLOCKED_TAB) throw new Error("Cannot access a chrome:// URL");
      calls.push({ tab: target.tabId, fn: func.name, arg: args[0] });
      return [{ result: func.name === "readPageText" ? JOB_TEXT : undefined }];
    },
  },
  storage: {
    local: {
      get: () => new Promise((resolve) => pendingReads.push(resolve)),
    },
  },
  action: {
    setBadgeText: ({ tabId, text }) => calls.push({ tab: tabId, fn: "badge", arg: text }),
    setTitle: async ({ tabId, title }) => { calls.push({ tab: tabId, fn: "title", arg: title }); },
    onClicked: { addListener: (f) => (listeners.click = f) },
  },
  commands: { onCommand: { addListener: (f) => (listeners.command = f) } },
  tabs: { query: async () => [] },
  runtime: { getManifest: () => MANIFEST },
};

await import("../src/background.js");

const flush = () => new Promise((r) => setImmediate(r));
const panels = (tab) =>
  calls.filter((c) => c.tab === tab && c.fn === "showPanel").map((c) => c.arg.status);
const titles = (tab) => calls.filter((c) => c.tab === tab && c.fn === "title").map((c) => c.arg);
const badges = (tab) => calls.filter((c) => c.tab === tab && c.fn === "badge").map((c) => c.arg);

test("one run shows loading, then the result", async () => {
  listeners.click({ id: 1 });
  await flush();
  pendingReads.shift()({ profile: "I know Python." });
  await flush();
  assert.deepEqual(panels(1), ["loading", "done"]);
  assert.deepEqual(badges(1), [""]);
  assert.deepEqual(titles(1), [MANIFEST.action.default_title]);
});

test("an older run that finishes last does not overwrite the newer panel", async () => {
  listeners.click({ id: 2 });
  await flush();
  const first = pendingReads.shift();
  listeners.click({ id: 2 });
  await flush();
  const second = pendingReads.shift();

  second({ profile: "I know SQL." });
  await flush();
  first({ profile: "I know Python." });
  await flush();

  assert.deepEqual(panels(2), ["loading", "loading", "done"]);
  const done = calls.filter((c) => c.tab === 2 && c.arg?.status === "done");
  assert.deepEqual(done[0].arg.result.matched, ["sql"]);
});

test("an older run that fails late sets no error badge or panel", async () => {
  listeners.click({ id: 3 });
  await flush();
  const first = pendingReads.shift();
  listeners.click({ id: 3 });
  await flush();
  const second = pendingReads.shift();

  second({ profile: "I know SQL." });
  await flush();
  first({}); // no profile: this run throws
  await flush();

  assert.deepEqual(panels(3), ["loading", "loading", "done"]);
  assert.deepEqual(badges(3), [""]);
  assert.deepEqual(titles(3), [MANIFEST.action.default_title]);
});

test("runs on different tabs do not cancel each other", async () => {
  listeners.click({ id: 4 });
  await flush();
  const a = pendingReads.shift();
  listeners.click({ id: 5 });
  await flush();
  const b = pendingReads.shift();

  b({ profile: "I know SQL." });
  a({ profile: "I know Python." });
  await flush();

  assert.deepEqual(panels(4), ["loading", "done"]);
  assert.deepEqual(panels(5), ["loading", "done"]);
});

test("a failed run shows the error panel and the ! badge", async () => {
  listeners.click({ id: 6 });
  await flush();
  pendingReads.shift()({});
  await flush();
  assert.deepEqual(panels(6), ["loading", "error"]);
  assert.deepEqual(badges(6), ["!"]);
  assert.deepEqual(titles(6), ["Job Fit Checker: Open the extension options and save your profile first."]);
});

test("on a page that blocks extensions, the icon tooltip says why", async () => {
  listeners.click({ id: BLOCKED_TAB });
  await flush();
  assert.deepEqual(badges(BLOCKED_TAB), ["!"]);
  const t = titles(BLOCKED_TAB);
  assert.deepEqual(t[0], "Job Fit Checker: Cannot access a chrome:// URL");
  assert.equal(t.length, 2);
  assert.match(t[1], /could not draw its panel on this page/);
});

test("the shortcut does nothing when there is no active tab", async () => {
  const before = calls.length;
  await listeners.command("check-fit");
  await flush();
  assert.equal(calls.length, before);
});
