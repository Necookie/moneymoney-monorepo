import { ClerkFailed, ClerkLoading, SignIn } from '@clerk/react';
import { Logo, TAGLINE } from '@/components/brand';
import { CardArches } from '@/components/card-arches';

/**
 * Sign-in only: Money Money is a private, single-user instance, so there is no public sign-up
 * page. (Also set Clerk → Configure → Restrictions → Sign-up mode to "Restricted".)
 */
export function SignInPage() {
  return (
    <main className="grid min-h-dvh content-start gap-8 p-4 lg:grid-cols-2 lg:content-stretch lg:gap-0">
      <section className="relative flex aspect-[358/226] flex-col justify-between overflow-hidden rounded-[20px] bg-ink p-[22px] text-canvas sm:mx-auto sm:w-full sm:max-w-[400px] lg:mx-0 lg:aspect-auto lg:max-w-none lg:justify-start lg:gap-8 lg:p-12">
        <CardArches className="absolute inset-0 size-full" />
        <Logo height={28} accent className="relative" />
        <div className="relative max-w-[150px] lg:max-w-none">
          <p className="text-[22px] leading-7 font-semibold tracking-[-0.035em]">Money Money</p>
          <h1 className="text-on-dark">{TAGLINE}</h1>
        </div>
      </section>
      <section className="flex items-start justify-center lg:items-center">
        <div className="flex w-full max-w-[400px] flex-col gap-6">
          <div>
            <h2 className="text-[22px] leading-7 font-semibold tracking-[-0.035em]">Sign in</h2>
            <p className="mt-1 text-muted">This is a private instance for its owner.</p>
          </div>
          <ClerkLoading>
            <div
              aria-label="Loading sign-in"
              className="h-[380px] w-full animate-pulse rounded-card bg-soft"
            />
          </ClerkLoading>
          <ClerkFailed>
            <p role="alert" className="rounded-card bg-soft p-4 text-negative">
              Sign-in couldn&apos;t load. Check your connection (or any content blocker) and reload
              the page.
            </p>
          </ClerkFailed>
          <SignIn
            path="/sign-in"
            routing="path"
            withSignUp={false}
            transferable={false}
            fallbackRedirectUrl="/"
            appearance={{
              elements: {
                footerAction: { display: 'none' },
                rootBox: { width: '100%' },
                cardBox: { width: '100%', boxShadow: 'none', border: '1px solid #D9D9D9' },
              },
            }}
          />
        </div>
      </section>
    </main>
  );
}
