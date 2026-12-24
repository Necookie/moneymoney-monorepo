# ADR 0008 — The web app is a Vite single-page app, not Next.js

**Status:** accepted · 2026-12-24

**Context.** Every screen is private, interactive and loads its data in the browser from the API. The
app used Next.js for routing, a sign-in redirect and two small server routes, and paid for it with slow
builds, a slow dev server and an adapter (OpenNext) between the build and Cloudflare.

**Decision.** `apps/web` is built with Vite and routed with React Router. Cloudflare serves the files
directly. A small Worker (`apps/web/worker`) answers `/api/android/releases` and `/download/android`.

**Consequences.**

- On one machine the production build went from 17 s to 1.5 s, and `pnpm dev` from 5.5 s to about 0.5 s
  until the first response.
- The sign-in redirect happens in the browser. That is navigation, not protection: the files hold no
  financial data, and the API still checks the token and the owner list on every request.
- The app needs JavaScript, and nothing is rendered on the server. Fine for a private app; a public
  marketing page should be a separate site.
- The Worker no longer needs `CLERK_SECRET_KEY`.
