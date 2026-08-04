/**
 * background.js — Manifest V3 service worker.
 * Single source of truth for "is monitoring on?", owns:
 *   - batching + flushing page events to the backend
 *   - periodic screenshot capture of the active tab (visual signal)
 *   - broadcasting on/off state to every content script
 */

const BACKEND_URL = "http://localhost:8000";
const SCREENSHOT_INTERVAL_MS = 15000; // capture at most every 15s
const FLUSH_INTERVAL_MS = 5000; // send batched events every 5s

let sessionId = null;
let active = false;
let eventQueue = [];
let screenshotTimer = null;
let flushTimer = null;

async function getState() {
  const stored = await chrome.storage.local.get(["active", "sessionId"]);
  active = !!stored.active;
  sessionId = stored.sessionId || null;
}

async function setActive(newActive) {
  active = newActive;
  if (newActive && !sessionId) {
    sessionId = crypto.randomUUID();
  }
  await chrome.storage.local.set({ active, sessionId });
  broadcastState();
  if (active) {
    startTimers();
    chrome.action.setBadgeText({ text: "ON" });
    chrome.action.setBadgeBackgroundColor({ color: "#2e7d32" });
  } else {
    stopTimers();
    flushQueue(); // send anything left, then stop
    chrome.action.setBadgeText({ text: "" });
  }
}

function broadcastState() {
  chrome.tabs.query({}, (tabs) => {
    for (const tab of tabs) {
      chrome.tabs.sendMessage(
        tab.id,
        { type: "MONITORING_STATE_CHANGED", active },
        () => chrome.runtime.lastError // swallow "no receiver" errors
      );
    }
  });
}

function startTimers() {
  stopTimers();
  screenshotTimer = setInterval(captureScreenshot, SCREENSHOT_INTERVAL_MS);
  flushTimer = setInterval(flushQueue, FLUSH_INTERVAL_MS);
}

function stopTimers() {
  clearInterval(screenshotTimer);
  clearInterval(flushTimer);
  screenshotTimer = null;
  flushTimer = null;
}

async function captureScreenshot() {
  if (!active) return;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;
    const dataUrl = await chrome.tabs.captureVisibleTab({ format: "jpeg", quality: 40 });
    eventQueue.push({
      event_type: "screenshot",
      url: tab.url,
      title: tab.title,
      timestamp: new Date().toISOString(),
      detail: { image_base64: dataUrl },
    });
  } catch (err) {
    // Common benign cause: no active tab, or a chrome:// page we can't capture.
    console.warn("screenshot capture skipped:", err?.message);
  }
}

async function flushQueue() {
  if (eventQueue.length === 0) return;
  const batch = eventQueue.splice(0, eventQueue.length);
  try {
    await fetch(`${BACKEND_URL}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId, events: batch }),
    });
  } catch (err) {
    // Backend unreachable — put events back so we retry on next flush.
    eventQueue = batch.concat(eventQueue);
    console.warn("flush failed, will retry:", err?.message);
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "GET_STATUS") {
    sendResponse({ active, sessionId });
    return true;
  }
  if (msg.type === "SET_ACTIVE") {
    setActive(msg.active).then(() => sendResponse({ ok: true }));
    return true; // async response
  }
  if (msg.type === "PAGE_EVENT") {
    if (active) eventQueue.push(msg.payload);
    return false;
  }
  if (msg.type === "CLEAR_DATA") {
    fetch(`${BACKEND_URL}/sessions/${sessionId}`, { method: "DELETE" })
      .catch((e) => console.warn("clear failed:", e?.message))
      .finally(() => {
        sessionId = null;
        chrome.storage.local.remove(["sessionId"]);
        sendResponse({ ok: true });
      });
    return true;
  }
});

chrome.runtime.onInstalled.addListener(getState);
getState();
