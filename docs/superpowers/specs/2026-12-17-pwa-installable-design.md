# Installable PWA (option a) — design (small change)

Date: 2026-12-17 · Branch: `feat/pwa-installable` · Owner picked option (a): installable only, pages stay online.

## Intent

Fragranto opens like an app on the owner's phone: home-screen icon, standalone window (no browser
chrome), brand splash color — without any offline data machinery.

## Decisions

- **Web app manifest** via `app/manifest.ts` (Next metadata route): name "Fragranto Prestige",
  short name "Fragranto", `display: "standalone"`, `start_url: "/"`, dark `#0c0b0d` background and
  theme color, icons served from `public/icons/` (192 and 512, copied from the incumbent
  `app/icon.png` identity — no new art).
- **Apple**: the existing `app/apple-icon.png` stays the touch icon (Next links it); metadata adds
  `appleWebApp: { capable: true, title: "Fragranto", statusBarStyle: "black-translucent" }` — the
  layout already pads for safe areas.
- **Theme color**: light `#f4eee5` / dark `#0c0b0d` via the viewport export (matches the app's
  tokens).
- **No service worker** in this scope: option (a) is install-only; pages stay online. (Modern
  Chrome no longer requires a service worker for installability.)
- No custom install button / `navigator.install` JS — the browser's own install UI is the standard
  cross-browser path (Modern Web Guidance gates its `install` guide as volatile; noted in chat).

## Non-goals

Offline reading/writing, push notifications, App Store packaging, icon redesign.

## Verification

`next build`; browser: `/manifest.webmanifest` returns the manifest JSON, the page carries
`<link rel="manifest">`, `apple-touch-icon`, and theme-color meta, icons resolve 200; suite green;
scratch DB untouched (re-seeded anyway for hygiene).
