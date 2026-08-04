const statusEl = document.getElementById("status");
const toggleBtn = document.getElementById("toggleBtn");
const clearBtn = document.getElementById("clearBtn");

function render(active) {
  statusEl.textContent = active ? "Monitoring: ON" : "Monitoring: OFF";
  statusEl.className = "status" + (active ? " on" : "");
  toggleBtn.textContent = active ? "Stop Monitoring" : "Start Monitoring";
  toggleBtn.className = active ? "stop" : "";
}

chrome.runtime.sendMessage({ type: "GET_STATUS" }, (res) => {
  render(!!res?.active);
});

function requestScreenshotPermission() {
  // `activeTab` only grants captureVisibleTab for the instant the user
  // clicked the extension icon — it expires before our next timer
  // tick. Requesting `<all_urls>` as an *optional* permission here
  // (inside this click handler, so it's still a user gesture) makes
  // the grant persistent, so screenshots keep working for the whole
  // session instead of silently failing after the first capture.
  return new Promise((resolve) => {
    chrome.permissions.request({ origins: ["<all_urls>"] }, (granted) => {
      resolve(granted);
    });
  });
}

toggleBtn.addEventListener("click", async () => {
  chrome.runtime.sendMessage({ type: "GET_STATUS" }, async (res) => {
    const next = !res?.active;

    if (next) {
      const granted = await requestScreenshotPermission();
      if (!granted) {
        statusEl.textContent =
          "Screenshot permission denied — click/scroll/nav will still be tracked.";
      }
    }

    chrome.runtime.sendMessage({ type: "SET_ACTIVE", active: next }, () => {
      render(next);
    });
  });
});

clearBtn.addEventListener("click", () => {
  clearBtn.textContent = "Clearing…";
  chrome.runtime.sendMessage({ type: "CLEAR_DATA" }, () => {
    clearBtn.textContent = "Clear My Data";
  });
});
