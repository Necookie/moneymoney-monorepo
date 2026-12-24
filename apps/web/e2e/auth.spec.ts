import { expect, test } from '@playwright/test';
import { fakeClerk } from './clerk';

/**
 * Unauthenticated behaviour. Authenticated journeys need a real Clerk instance and test user —
 * see docs/deployment/cloudflare-web.md ("Authenticated E2E with Clerk testing tokens").
 */

test.beforeEach(({ page }) => fakeClerk(page));

const PROTECTED_ROUTES = [
  '/',
  '/transactions',
  '/spending',
  '/calendar',
  '/forecast',
  '/budgets',
  '/goals',
  '/accounts',
  '/insights',
  '/settings',
];

test.describe('signed-out visitors', () => {
  for (const path of PROTECTED_ROUTES) {
    test(`${path} redirects to /sign-in`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/sign-in(\?|\/|$)/);
      const url = new URL(page.url());
      // The original destination is preserved for after sign-in.
      expect(url.searchParams.get('redirect_url') ?? '').toContain(path === '/' ? '' : path);
    });
  }

  test('nothing is asked of the API before signing in', async ({ page }) => {
    const calls: string[] = [];
    page.on('request', (r) => {
      if (new URL(r.url()).pathname.startsWith('/api/v1')) calls.push(r.url());
    });
    await page.goto('/transactions');
    await expect(page).toHaveURL(/\/sign-in/);
    expect(calls).toEqual([]);
  });
});

test.describe('server routes', () => {
  test('addresses outside the app are not answered with the app', async ({ request }) => {
    const res = await request.get('/api/nope');
    expect(res.status()).toBe(404);
    expect(res.headers()['content-type']).toContain('application/json');
  });
});

test.describe('sign-in page', () => {
  test('renders the brand and tagline', async ({ page }) => {
    const response = await page.goto('/sign-in');
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/money money\./);
    await expect(page.getByRole('img', { name: 'Money Money' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Know your money before you spend it.' }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByText('This is a private instance for its owner.')).toBeVisible();
  });

  test('offers no public sign-up route', async ({ page }) => {
    await page.goto('/sign-up');
    await expect(page).not.toHaveURL(/\/sign-up$/);
  });

  test('sends security headers and asks search engines not to index', async ({ page }) => {
    const response = await page.goto('/sign-in');
    const headers = response?.headers() ?? {};
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-content-type-options']).toBe('nosniff');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });
});
