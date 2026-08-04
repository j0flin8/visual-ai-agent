# Testing notes

## Backend (`backend/`)

Ran as a scripted functional test against the real FastAPI app with a
SQLite backend (swap-in for Postgres, same SQLAlchemy models):

- `GET /health` → 200
- `POST /events` with a mixed batch (click, scroll, screenshot) → 201,
  correct `stored` count
- `GET /sessions` → session appears with correct `event_count`
- `GET /sessions/{id}/events` → correct events returned
- Second `POST /events` batch reusing the same `session_id` → events
  accumulate on the same session instead of creating a duplicate
- `GET /sessions/{id}/events` for an unknown id → 404
- `DELETE /sessions/{id}` → 204, cascades and removes the session's
  events (`GET /sessions` afterward returns empty)
- `DELETE` on an already-deleted / never-existing session → 204,
  safe no-op (doesn't 500)

All passed. Run it yourself:

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt httpx
DATABASE_URL="sqlite:///./test.db" python -m pytest  # if you add pytest tests, or
# see git history for the inline script used to verify this manually
```

## Extension (`extension/`)

- `manifest.json` — validated as well-formed JSON
- `content.js`, `background.js`, `popup.js` — validated with
  `node --check <file>` (syntax-only; these are browser-context files
  and can't run standalone in Node, but this catches typos/syntax
  errors before loading into Chrome)
- Manually load-tested in `chrome://extensions` → "Load unpacked"

## Bug found and fixed during review

`chrome.tabs.captureVisibleTab()` was originally relying only on the
`activeTab` permission. `activeTab` grants access **only for the
instant the user invokes the extension** (e.g. clicking the toolbar
icon) — it does not persist. Since `background.js` captures
screenshots on a recurring 15s timer, every capture *after* the first
would silently fail once that transient grant expired, even though
monitoring showed as "ON".

**Fix:** `<all_urls>` is now declared as an `optional_host_permission`
and requested explicitly via `chrome.permissions.request()` inside the
popup's "Start Monitoring" click handler — still a genuine user
gesture, so Chrome allows the request, but the resulting grant is
persistent rather than transient. If the user declines, monitoring
still proceeds for click/scroll/navigation events; only screenshots
are skipped, and the popup says so.
