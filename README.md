# Novanta Pizza — Ninety seconds

**Live demo:** https://restaurant-demo-pizzeria-novanta.vercel.app (simulated orders; the dashboard is included, and changes stay in your browser).

An ordering website for a Neapolitan pizzeria, built on the Profit Studio
Restaurant & Ordering Engine. A pie bakes in about ninety seconds at 905°F,
so the site is a clock: a whole margherita turns once every ninety seconds on
the home page, and the same dial tracks each order. Menu, pickup and delivery,
checkout, live order tracking and the restaurant's dashboard are included.

Novanta Pizza is a fictional business; its pictures are AI illustrations
(`PHOTOS.md`).

```sh
npm install
npm run dev            # preview on http://127.0.0.1:5610 (simulated orders, no dashboard)
npm run build:demo     # the public demo in dist/ (demo dashboard, simulated orders)
npm run serve:demo     # serve that build locally
npm run build          # production (needs the restaurant's two public Supabase values)
npm test               # content, business data, fictional data and the three builds
```

Read `AGENTS.md` before changing anything, `CUSTOMIZE.md` for what to change
and where, and `RESTAURANT_ENGINE.md` for how the three modes work.

Code: MIT. Pictures: their own terms, in `PHOTOS.md`.
