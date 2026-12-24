# Web app on Cloudflare Workers (`apps/web`)

A Vite + React single-page app. Cloudflare serves the built files, and a small Worker answers the two
Android download routes. All financial data comes from the Money Money API (`VITE_API_URL`, base path
`/api/v1`) with a Clerk session token as a bearer token; the Worker stores nothing.

## Files

| File | Purpose |
|---|---|
| `apps/web/vite.config.ts` | Build and dev server (port 3000). In dev it also answers the Worker's routes. |
| `apps/web/src/pages.ts`, `src/router.tsx` | The list of pages, and the routes around them. |
| `apps/web/src/features/auth/require-auth.tsx` | Sends signed-out visitors to `/sign-in`. |
| `apps/web/worker/index.ts` | `/api/android/releases` and `/download/android`. |
| `apps/web/public/_headers` | Security headers, and long-lived caching for `/assets/*`. |
| `apps/web/wrangler.jsonc` | Worker `moneymoney-web`: custom domain, static files, which paths run the Worker. |

## Environment variables

| Name | Where | Notes |
|---|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | **build** environment | Required. Inlined into the JavaScript. |
| `VITE_API_URL` | **build** environment | Defaults to `https://api-moneymoney.dheynorlanda.me`. No trailing slash, no `/api/v1`. |
| `GITHUB_RELEASES_TOKEN` | Worker secret, optional | Raises GitHub's rate limit when looking up releases. |

`VITE_*` values are public: they are compiled into the files. Put them in the shell or in a git-ignored
`apps/web/.env.local` / `.env.production.local`. Setting them as Worker variables does nothing.

**Coming from the Next.js version:** rename `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `NEXT_PUBLIC_API_URL`
in your `.env.local` to the names above. `CLERK_SECRET_KEY` is no longer used by the web app; after the
first deploy you can remove it with `npx wrangler secret delete CLERK_SECRET_KEY`.

## Clerk configuration (dashboard)

1. **Sign-up mode → Restricted** (Configure → Restrictions). The app has no sign-up page, but only the
   dashboard setting actually prevents new accounts.
2. **Paths**: sign-in URL `/sign-in`, after sign-in `/`.
3. **Production instance domain**: the web app's domain, with a `pk_live_…` key.
4. The API must trust the web origin: set its `CORS_ORIGINS` (and the token `azp` allow-list) to the
   deployed origin, and `OWNER_CLERK_USER_IDS` to your Clerk user id. Any other signed-in user gets a 403,
   which the web app shows as a "private instance" screen.

## Build, preview, deploy

```sh
# from the repo root: build the workspace packages the app depends on
pnpm --filter "@mm/web^..." build

cd apps/web
pnpm dev        # http://localhost:3000
pnpm preview    # production build on the local Workers runtime
pnpm run deploy # production build + deploy (`pnpm deploy` is a different, built-in command)
```

Roll back with `npx wrangler rollback <version-id>`. The GitHub "Deploy web" workflow does the same
build; it needs the secrets `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit) and `CLOUDFLARE_ACCOUNT_ID`,
and the variable `VITE_CLERK_PUBLISHABLE_KEY` (or its old `NEXT_PUBLIC_` name), in the `production`
environment.

If Windows Application Control blocks a native binary ("An Application Control policy has blocked this
file"), use the GitHub workflow to deploy. `pnpm dev` doesn't need `workerd.exe`, but Vite and Tailwind
have native parts of their own.

## Tests

```sh
cd apps/web
pnpm test && pnpm typecheck && pnpm lint
npx playwright install chromium   # once
pnpm test:e2e
```

The E2E suite covers signed-out visitors: redirects, headers, the sign-in page and the Worker routes. It
runs the production build on the local Workers runtime with Clerk's servers faked (`e2e/clerk.ts`), so it
needs no keys. Signed-in journeys aren't covered; they need a Clerk **development** instance with a test
user, and an API that lists that user as an owner.
