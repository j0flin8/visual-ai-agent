# Visual AI Agent — Chrome Extension

A Chrome browser extension that acts as a **consent-based visual AI agent**:
it observes a user's on-page activity (clicks, scrolls, navigation) and,
when enabled, captures periodic screenshots of the active tab, then ships
that activity to a FastAPI backend which persists it to Postgres.

> **Consent-first design.** Monitoring only runs after the user explicitly
> clicks "Start Monitoring" in the popup. A persistent badge on the
> extension icon shows when capture is active, and the user can stop it
> or wipe their data at any time. This is deliberate: the same capture
> primitives used here (`chrome.tabs.captureVisibleTab`, DOM event
> listeners) are also what spyware is built from — the only thing that
> tells them apart is visibility and consent, so that's treated as a
> first-class requirement, not an afterthought.

## Architecture

```
┌─────────────────┐      events       ┌──────────────────┐      HTTP POST      ┌─────────────────┐
│  content.js      │ ───────────────▶ │  background.js    │ ──────────────────▶ │  FastAPI backend │
│  (runs on page)   │  postMessage/    │  (service worker)  │   /events           │  + Postgres      │
│  click/scroll/nav │  chrome.runtime  │  batches, screenshots,                  │                  │
└─────────────────┘                    │  talks to backend  │                    └─────────────────┘
                                        └──────────────────┘
                                                 ▲
                                                 │ start/stop, status
                                        ┌──────────────────┐
                                        │  popup.html/js    │
                                        │  (user control UI)│
                                        └──────────────────┘
```

- **content script** — injected into every page, listens to DOM events
  (click, scroll, input focus, navigation via History API), and forwards
  lightweight event descriptors (never raw keystrokes/passwords) to the
  background worker.
- **background service worker** — the extension's brain. Owns the
  on/off state, batches events, takes screenshots on a timer
  (`chrome.tabs.captureVisibleTab`) while active, and POSTs batches to
  the backend.
- **popup** — the only UI a user sees. Start/Stop toggle, live status,
  and a "clear my data" action.
- **backend (FastAPI)** — `/events` ingest endpoint, `/sessions` to
  list what's been captured, Postgres for storage via SQLAlchemy.

## Repo layout

```
extension/     Chrome extension (Manifest V3)
backend/       FastAPI + Postgres ingestion service
```

See `extension/README.md` and `backend/README.md` for setup steps.

## Git history note

This repo was built incrementally, one component per branch, merged
into `main` with `--no-ff` so the individual commits and branch points
stay visible in `git log --graph`. Nothing was squashed.
