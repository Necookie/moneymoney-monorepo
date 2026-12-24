import { ClerkProvider } from '@clerk/react';
import { lazy, useEffect, type ReactNode } from 'react';
import { createBrowserRouter, Outlet, ScrollRestoration, useNavigate } from 'react-router';
import { NotFound } from '@/components/not-found';
import { Providers } from '@/components/providers';
import { RouteError } from '@/components/route-error';
import { AppShell } from '@/components/shell/app-shell';
import { Toaster } from '@/components/toaster';
import { RequireAuth } from '@/features/auth/require-auth';
import { SignInPage } from '@/features/auth/sign-in-page';
import { CLERK_PUBLISHABLE_KEY } from '@/lib/env';
import { loadOrReload } from '@/lib/stale-build';
import { PAGES } from './pages';

const clerkAppearance = {
  variables: {
    colorPrimary: '#000000',
    colorForeground: '#000000',
    colorMutedForeground: '#595959',
    colorBackground: '#FFFFFF',
    colorInput: '#FFFFFF',
    colorInputForeground: '#000000',
    colorDanger: '#B42318',
    colorSuccess: '#000000',
    colorWarning: '#000000',
    fontFamily: "'Geist Variable', ui-sans-serif, system-ui, sans-serif",
    borderRadius: '14px',
  },
};

/** Clerk lives inside the router so its redirects are page changes, not reloads. */
function Root() {
  const navigate = useNavigate();
  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signInFallbackRedirectUrl="/"
      afterSignOutUrl="/sign-in"
      appearance={clerkAppearance}
    >
      <Outlet />
      <Toaster />
      <ScrollRestoration />
    </ClerkProvider>
  );
}

function AppLayout() {
  return (
    <RequireAuth>
      <Providers>
        <AppShell>
          <Outlet />
        </AppShell>
      </Providers>
    </RequireAuth>
  );
}

function Titled({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · money money.`;
  }, [title]);
  return children;
}

export const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <RouteError />,
    children: [
      {
        // `/*` because Clerk adds its own steps, such as /sign-in/factor-two.
        path: '/sign-in/*',
        element: (
          <Titled title="Sign in">
            <SignInPage />
          </Titled>
        ),
      },
      {
        element: <AppLayout />,
        children: [
          {
            // Inside the layout, so a page that crashes keeps the navigation around it.
            errorElement: <RouteError />,
            children: PAGES.map(({ path, title, load }) => {
              const Component = lazy(() => loadOrReload(load));
              return {
                path,
                element: (
                  <Titled title={title}>
                    <Component />
                  </Titled>
                ),
              };
            }),
          },
        ],
      },
      {
        path: '*',
        element: (
          <RequireAuth>
            <Titled title="Page not found">
              <NotFound />
            </Titled>
          </RequireAuth>
        ),
      },
    ],
  },
]);
