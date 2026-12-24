import { fetchAndroidCatalog } from './android-releases';

export interface Env {
  /** Optional: raises GitHub's rate limit for the release lookup. */
  GITHUB_RELEASES_TOKEN?: string;
}

/** Public JSON catalogue of APK releases, read by the web install card and the Android app. */
async function androidReleases(env: Env): Promise<Response> {
  try {
    return Response.json(await fetchAndroidCatalog(env.GITHUB_RELEASES_TOKEN), {
      headers: {
        'cache-control': 'public, max-age=60, s-maxage=300',
        'access-control-allow-origin': '*',
      },
    });
  } catch (err) {
    return Response.json(
      { error: { code: 'releases_unavailable', message: (err as Error).message } },
      { status: 502, headers: { 'cache-control': 'no-store' } },
    );
  }
}

/**
 * Stable install link: always redirects to the newest APK. The QR code uses it, so a phone can
 * install without signing in on the website first.
 */
async function downloadAndroid(request: Request, env: Env): Promise<Response> {
  const latest = await fetchAndroidCatalog(env.GITHUB_RELEASES_TOKEN)
    .then((catalog) => catalog.latest)
    .catch(() => null);
  const location = latest?.apk.url ?? new URL('/settings#android', request.url).href;
  return new Response(null, {
    status: 302,
    headers: { location, 'cache-control': 'no-store' },
  });
}

/** The two routes that need a server; null for everything else. */
export async function handleRoute(request: Request, env: Env): Promise<Response | null> {
  const { pathname } = new URL(request.url);
  const handler =
    pathname === '/api/android/releases'
      ? () => androidReleases(env)
      : pathname === '/download/android'
        ? () => downloadAndroid(request, env)
        : null;
  if (!handler) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
  }
  return handler();
}

/**
 * The app itself is static files, served by Cloudflare without running this Worker. Only the
 * paths in `run_worker_first` (wrangler.jsonc) get here.
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const response =
      (await handleRoute(request, env)) ?? Response.json({ error: 'not_found' }, { status: 404 });
    // `public/_headers` covers static files only.
    response.headers.set('x-content-type-options', 'nosniff');
    return response;
  },
};
