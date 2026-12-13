// Service worker: shortcut -> read page text -> analyse -> show panel on the page.
import { clip, mockAnalyze } from "./core.js";
import { analyzeWithGemini } from "./gemini.js";
import { MAX_JOB_CHARS } from "./config.js";

// Runs INSIDE the page. Must be self-contained (no imports, no outer variables).
function readPageText(max) {
  return document.body.innerText.slice(0, max * 2);
}

// Runs INSIDE the page. Draws the result with textContent only, never innerHTML,
// so text from the job page or the model cannot inject markup.
function showPanel(state) {
  document.getElementById("jfc-host")?.remove();
  const host = document.createElement("div");
  host.id = "jfc-host";
  host.style.cssText = "position:fixed;top:12px;right:12px;z-index:2147483647;";
  const root = host.attachShadow({ mode: "closed" });
  const el = (tag, text, css) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (css) e.style.cssText = css;
    return e;
  };
  const box = el("div", undefined,
    "all:initial;display:block;box-sizing:border-box;width:320px;max-height:80vh;overflow:auto;" +
    "background:#fff;color:#111;border:1px solid #888;border-radius:8px;padding:12px;" +
    "font:14px/1.4 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3)");
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Job Fit Checker");
  box.setAttribute("aria-live", "polite");
  const close = el("button", "Close", "float:right;font:inherit;cursor:pointer");
  close.onclick = () => host.remove();
  box.addEventListener("keydown", (e) => { if (e.key === "Escape") host.remove(); });
  box.append(close, el("b", "Job Fit Checker"));
  if (state.status === "loading") {
    box.append(el("p", "Analysing this page..."));
  } else if (state.status === "error") {
    box.append(el("p", "Error: " + state.message, "color:#b00020"));
  } else {
    const r = state.result;
    if (r.mock) box.append(el("p", "MOCK MODE: no API key set, keyword match only.", "background:#fff3cd;padding:4px"));
    box.append(el("p", r.score + " / 10", "font-size:28px;font-weight:bold;margin:8px 0"));
    box.append(el("p", r.summary));
    for (const [title, list] of [["Matched skills", r.matched], ["Gaps", r.gaps]]) {
      box.append(el("div", title, "font-weight:bold;margin-top:8px"));
      const ul = el("ul", undefined, "margin:4px 0;padding-left:20px");
      for (const s of list.length ? list : ["none"]) ul.append(el("li", s));
      box.append(ul);
    }
  }
  root.append(box);
  document.documentElement.append(host);
  // Keyboard users can press Escape or Enter on Close without hunting for the panel.
  if (state.status !== "loading") close.focus();
}

async function runInPage(tabId, func, args) {
  const [res] = await chrome.scripting.executeScript({ target: { tabId }, func, args });
  return res?.result;
}

const DEFAULT_TITLE = chrome.runtime.getManifest().action.default_title;
const BLOCKED_TITLE =
  "Job Fit Checker could not draw its panel on this page. Chrome blocks extensions on " +
  "browser pages (chrome://), the Chrome Web Store and the built-in PDF viewer.";

// Tooltip of the toolbar icon for one tab. Failures (for example the tab was closed) are ignored.
function setTooltip(tabId, title) {
  chrome.action.setTitle({ tabId, title: clip(title, 200) }).catch(() => {});
}

// Newest run per tab. A run that is no longer the newest one (the user pressed the
// shortcut again before it finished) drops its result instead of drawing over the newer panel.
const latestRun = new Map();
let runCount = 0;

async function run(tab) {
  const id = ++runCount;
  latestRun.set(tab.id, id);
  const isLatest = () => latestRun.get(tab.id) === id;
  try {
    await runInPage(tab.id, showPanel, [{ status: "loading" }]);
    const jobText = await runInPage(tab.id, readPageText, [MAX_JOB_CHARS]);
    if (!jobText || jobText.trim().length < 50) throw new Error("This page has almost no visible text.");
    const { apiKey, profile } = await chrome.storage.local.get(["apiKey", "profile"]);
    if (!profile || !profile.trim()) throw new Error("Open the extension options and save your profile first.");
    const result = apiKey
      ? await analyzeWithGemini(jobText, profile, apiKey)
      : mockAnalyze(jobText, profile);
    if (!isLatest()) return;
    await runInPage(tab.id, showPanel, [{ status: "done", result }]);
    chrome.action.setBadgeText({ tabId: tab.id, text: "" });
    setTooltip(tab.id, DEFAULT_TITLE);
  } catch (e) {
    if (!isLatest()) return;
    console.error("Job Fit Checker:", e.message);
    // Pages like chrome:// block injection, so the panel itself may be impossible. The badge
    // and the icon's tooltip are the fallback: hovering the icon shows the reason.
    chrome.action.setBadgeText({ tabId: tab.id, text: "!" });
    setTooltip(tab.id, `Job Fit Checker: ${e.message}`);
    try {
      await runInPage(tab.id, showPanel, [{ status: "error", message: e.message }]);
    } catch (e2) {
      console.error("Job Fit Checker: could not show the error panel:", e2.message);
      setTooltip(tab.id, BLOCKED_TITLE);
    }
  } finally {
    if (isLatest()) latestRun.delete(tab.id);
  }
}

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== "check-fit") return;
  const tab = await activeTab();
  // No tab (for example a window with only a devtools pane): nothing to read, so do nothing.
  if (tab?.id !== undefined) run(tab);
});
chrome.action.onClicked.addListener((tab) => run(tab));
