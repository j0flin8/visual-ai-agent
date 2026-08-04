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

toggleBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "GET_STATUS" }, (res) => {
    const next = !res?.active;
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
