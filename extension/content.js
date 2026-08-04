/**
 * content.js
 * Runs in the context of every page. Only ever *reports events* —
 * never raw form values — and only when the background worker tells
 * us monitoring is active (background is the source of truth for
 * on/off state, driven by explicit user action in the popup).
 */

let monitoringActive = false;

// Ask the background worker for current state on load.
chrome.runtime.sendMessage({ type: "GET_STATUS" }, (res) => {
  monitoringActive = !!res?.active;
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "MONITORING_STATE_CHANGED") {
    monitoringActive = msg.active;
  }
});

function sendEvent(eventType, detail = {}) {
  if (!monitoringActive) return;
  chrome.runtime.sendMessage({
    type: "PAGE_EVENT",
    payload: {
      event_type: eventType,
      url: location.href,
      title: document.title,
      timestamp: new Date().toISOString(),
      detail,
    },
  });
}

// --- Click tracking ---
// We record *what kind* of element was clicked (tag, role, a short
// text snippet capped in length) — not full page content, and never
// the contents of password/email inputs.
document.addEventListener(
  "click",
  (e) => {
    const el = e.target;
    if (!el) return;
    const isSensitive =
      el.tagName === "INPUT" &&
      ["password", "email", "tel"].includes((el.type || "").toLowerCase());

    sendEvent("click", {
      tag: el.tagName,
      id: el.id || undefined,
      className: typeof el.className === "string" ? el.className : undefined,
      text: isSensitive ? undefined : (el.innerText || "").slice(0, 80),
    });
  },
  { capture: true }
);

// --- Scroll tracking (throttled) ---
let lastScrollSent = 0;
window.addEventListener(
  "scroll",
  () => {
    const now = Date.now();
    if (now - lastScrollSent < 1000) return; // throttle to 1/sec
    lastScrollSent = now;
    sendEvent("scroll", {
      scrollY: window.scrollY,
      scrollX: window.scrollX,
      pageHeight: document.documentElement.scrollHeight,
    });
  },
  { passive: true }
);

// --- Navigation tracking (SPA-aware via History API patching) ---
function reportNavigation(kind) {
  sendEvent("navigation", { kind });
}

const pushState = history.pushState;
history.pushState = function (...args) {
  pushState.apply(this, args);
  reportNavigation("pushState");
};

const replaceState = history.replaceState;
history.replaceState = function (...args) {
  replaceState.apply(this, args);
  reportNavigation("replaceState");
};

window.addEventListener("popstate", () => reportNavigation("popstate"));
window.addEventListener("load", () => reportNavigation("load"));
