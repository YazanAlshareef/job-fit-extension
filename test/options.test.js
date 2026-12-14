import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SOURCE = readFileSync("options.js", "utf8");

// Runs options.js in a fresh context with fake page elements and a fake
// chrome.storage.local, and returns handles to inspect them.
function loadOptions({ stored = {}, setFails = false } = {}) {
  const el = (value = "") => {
    const handlers = {};
    return { value, textContent: "", handlers, addEventListener: (type, f) => (handlers[type] = f) };
  };
  const page = { apiKey: el(), profile: el(), status: el(), save: el() };
  const writes = [];
  const timers = [];
  const context = {
    document: { getElementById: (id) => page[id] },
    chrome: {
      storage: {
        local: {
          get: async () => stored,
          set: async (items) => {
            if (setFails) throw new Error("QUOTA_BYTES quota exceeded");
            writes.push({ ...items }); // copy into this realm so deepEqual can compare it
          },
        },
      },
    },
    setTimeout: (f, ms) => timers.push({ f, ms }),
  };
  vm.runInNewContext(SOURCE, context);
  return { page, writes, timers };
}

const flush = () => new Promise((r) => setImmediate(r));

test("fills the form from storage", async () => {
  const { page } = loadOptions({ stored: { apiKey: "k-123", profile: "Python, SQL" } });
  await flush();
  assert.equal(page.apiKey.value, "k-123");
  assert.equal(page.profile.value, "Python, SQL");
});

test("leaves the form empty when nothing is stored", async () => {
  const { page } = loadOptions();
  await flush();
  assert.equal(page.apiKey.value, "");
  assert.equal(page.profile.value, "");
});

test("save trims both fields, says Saved, and clears the message after 2 s", async () => {
  const { page, writes, timers } = loadOptions();
  await flush();
  page.apiKey.value = "  k-456 \n";
  page.profile.value = "\n I know pandas.  ";
  await page.save.handlers.click();
  assert.deepEqual(writes, [{ apiKey: "k-456", profile: "I know pandas." }]);
  assert.equal(page.status.textContent, "Saved.");
  assert.equal(timers.length, 1);
  assert.equal(timers[0].ms, 2000);
  timers[0].f();
  assert.equal(page.status.textContent, "");
});

test("a failed save shows an error instead of Saved", async () => {
  const { page, writes } = loadOptions({ setFails: true });
  await flush();
  page.apiKey.value = "k";
  await page.save.handlers.click();
  assert.deepEqual(writes, []);
  assert.equal(page.status.textContent, "Could not save. Reload the page and try again.");
});
