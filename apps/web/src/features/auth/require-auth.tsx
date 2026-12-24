import { ClerkFailed, ClerkLoading, useAuth } from '@clerk/react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { Wordmark } from '@/components/brand';

/**
 * Shows its children only to a signed-in visitor; anyone else goes to the sign-in page and comes
 * back afterwards. This is navigation, not protection: the files hold no financial data, and the
 * API checks the token and the owner list on every request.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (isSignedIn) return children;
  if (isLoaded) {
    const back = encodeURIComponent(window.location.href);
    return <Navigate to={`/sign-in?redirect_url=${back}`} replace />;
  }
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <ClerkLoading>
        <div role="status" aria-label="Loading" className="animate-pulse">
          <Wordmark />
        </div>
      </ClerkLoading>
      <ClerkFailed>
        <Wordmark />
        <p role="alert" className="max-w-sm text-sm text-muted">
          Couldn&apos;t check your sign-in. Check your connection (or any content blocker) and
          reload the page.
        </p>
      </ClerkFailed>
    </main>
  );
}
