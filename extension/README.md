# extension/

Manifest V3 Chrome extension.

## Load it locally

1. `chrome://extensions`
2. Enable "Developer mode"
3. "Load unpacked" → select the `extension/` folder
4. Click the extension icon → "Start Monitoring"

## Files

- `manifest.json` — permissions, background worker, content script registration
- `content.js` — runs on every page, reports click/scroll/navigation events
- `background.js` — service worker: owns on/off state, batches events,
  captures screenshots on a timer, POSTs to the backend
- `popup.html` / `popup.js` — the user-facing on/off control + "clear my data"

## Backend URL

`background.js` posts to `http://localhost:8000` by default — point it
at wherever `backend/` is running.
