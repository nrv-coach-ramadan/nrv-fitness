# NRV Fitness — client app

Egyptian-Arabic PWA for fitness coaching: training programmes, nutrition, daily
check-ins, measurements (InBody), and subscriptions.

This repository is a **copy of the app as it runs in production**, so that tools
reading it see the same code the clients see.

## Files the app loads (index.html)

```
index.html
style.css            layout + component styles
energy.js            calorie / macro maths
foods.js             food database (per 100 g)
exlib-data.js        exercise library
exlib-more.js        exercise library, batch 2
exlib-more2.js       exercise library, batch 3
inbody_adjust.js     InBody reading rules
sb.js                Supabase client (auth + REST)
assets.js            exercise image paths
shell.js             the whole UI: screens, routing, forms, rendering
i18n.js              Arabic -> English map for the client UI
sw.js                service worker (static assets only)
manifest.webmanifest PWA manifest
icon-192.png, icon-512.png
fonts/               Cairo (Arabic) + IBM Plex Sans (numbers/latin)
```

`functions/_worker.js` is the Cloudflare Pages worker: it serves the app and the
server-side routes (`/api/inbody` and the coach-only endpoints).

## Design system

`index.html` loads the design layers in this order: `fonts/fonts.css`, `tokens.css`, `style.css`, `design.css`, and `ds.css`. `tokens.css` is the shared source for colour, spacing, type, radius and motion tokens; `style.css` retains the app's base and legacy layout; `design.css` supplies the visual layer; and `ds.css` normalises shared components and legacy class names. `theme.css`, `icons.js`, and `polish.js` remain in the repository but are not loaded by the app.

## How it is wired

- **Backend:** Supabase. Auth is phone + password, with Egyptian number
  normalisation in `sb.js`. Data access goes through PostgREST.
- **Money:** no payment gateway. The client picks a package (1500 EGP full /
  2000 EGP VIP), transfers by InstaPay or Vodafone Cash, uploads a receipt, and
  the coach approves the subscription by hand. Nothing activates automatically.
- **Offline:** the service worker caches static files only. Writes need the
  network.

## Conventions

- Arabic is the source language. `i18n.js` maps the visible Arabic strings to
  English by exact match; anything not in the map stays Arabic.
- Shared colour, spacing, type, radius and motion tokens live in `tokens.css`; legacy layout remains in `style.css`.
- Orange means action, gold means identity.
- Client-only content (coach notes, mistakes, breathing cues) is served from a
  role-checked server route, never from a public file.
