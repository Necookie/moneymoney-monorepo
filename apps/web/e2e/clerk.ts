import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { Page } from '@playwright/test';

const HOST = 'clerk.example.com';
/** A publishable key is just its host, encoded. This host doesn't exist. */
export const FAKE_PUBLISHABLE_KEY = `pk_live_${Buffer.from(`${HOST}$`).toString('base64').replace(/=+$/, '')}`;

const clerkDist = dirname(createRequire(import.meta.url).resolve('@clerk/clerk-js'));

/** Clerk's own components come from a second script; this draws an empty sign-in form instead. */
const uiStub = `globalThis.__internal_ClerkUICtor = class {
  async ensureMounted() {
    return new Proxy({}, { get: (_, name) => (name === 'then' ? undefined : () => undefined) });
  }
};`;

const environment = {
  object: 'environment',
  id: 'env_test',
  auth_config: { object: 'auth_config', id: 'aconf_test', single_session_mode: true },
  display_config: {
    object: 'display_config',
    id: 'dconf_test',
    instance_environment_type: 'production',
    application_name: 'money money.',
    preferred_sign_in_strategy: 'password',
    sign_in_url: '/sign-in',
    after_sign_out_all_url: '/sign-in',
  },
  user_settings: { attributes: {}, social: {}, actions: {}, sign_in: {}, sign_up: {} },
  organization_settings: { object: 'organization_settings', enabled: false },
  maintenance_mode: false,
};

/** A browser nobody has signed in on. */
const signedOut = {
  object: 'client',
  id: 'client_test',
  sessions: [],
  sign_in: null,
  sign_up: null,
  last_active_session_id: null,
  created_at: 0,
  updated_at: 0,
};

/**
 * Stands in for Clerk's servers, so signed-out behaviour can be tested without a Clerk instance
 * or real keys. The real clerk-js runs in the page; only the network behind it is faked.
 */
export async function fakeClerk(page: Page): Promise<void> {
  await page.route(`https://${HOST}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    const headers = {
      'access-control-allow-origin': route.request().headers().origin ?? '*',
      'access-control-allow-credentials': 'true',
    };
    const file = /\/npm\/@clerk\/clerk-js@[^/]+\/dist\/([\w.-]+)$/.exec(pathname)?.[1];
    if (file) {
      const body = await readFile(join(clerkDist, file));
      return route.fulfill({ body, contentType: 'text/javascript', headers });
    }
    if (pathname.includes('/npm/@clerk/ui@')) {
      return route.fulfill({ body: uiStub, contentType: 'text/javascript', headers });
    }
    if (pathname === '/v1/environment') return route.fulfill({ json: environment, headers });
    if (pathname === '/v1/client')
      return route.fulfill({ json: { response: signedOut, client: null }, headers });
    return route.abort();
  });
}
