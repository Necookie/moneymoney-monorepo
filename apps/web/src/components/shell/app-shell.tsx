import { SignOutButton, UserButton } from '@clerk/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { toast } from 'sonner';
import { Logo, TAGLINE } from '@/components/brand';
import { Icon } from '@/components/icons/icon';
import { ErrorState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Dialog, SheetContent } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/misc';
import { InstallAndroidDialog } from '@/features/android/install-android-dialog';
import { useTransactionDialog } from '@/features/transactions/transaction-dialog';
import { isApiError, isPrivateInstanceError, useApi } from '@/lib/api';
import { useMe } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { MenuContext } from './menu-context';
import { APP_NAV, isActive, MAIN_NAV, MENU_NAV, visibleItems, type NavItem } from './nav';

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const [menuOpen, setMenuOpen] = useState(false);
  const openMenu = useCallback(() => setMenuOpen(true), []);
  const { pathname } = useLocation();
  const { openCreate } = useTransactionDialog();

  useEffect(() => setMenuOpen(false), [pathname]);

  // Global shortcut: "N" opens "Add transaction" (ignored while typing or with modifiers).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
      )
        return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      e.preventDefault();
      openCreate();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openCreate]);

  if (me.isError && isPrivateInstanceError(me.error)) return <PrivateInstanceScreen />;

  return (
    <MenuContext.Provider value={openMenu}>
      <div className="flex min-h-dvh">
        <Sidebar onAdd={() => openCreate()} />
        <div className="flex min-w-0 flex-1 flex-col pt-[env(safe-area-inset-top)]">
          {me.data?.settings.demoMode ? <DemoBanner /> : null}
          <main
            id="main"
            className="mx-auto w-full max-w-[1080px] flex-1 px-4 pt-4 pb-[calc(112px+env(safe-area-inset-bottom))] sm:px-6 lg:px-10 lg:pt-8 lg:pb-12"
          >
            {me.isPending ? (
              <ShellSkeleton />
            ) : me.isError ? (
              <div className="mx-auto max-w-xl pt-10">
                <ErrorState
                  error={me.error}
                  title={
                    isApiError(me.error) && me.error.status === 401
                      ? 'Your session could not be verified'
                      : "Couldn't reach Money Money"
                  }
                  onRetry={() => void me.refetch()}
                />
                {isApiError(me.error) && me.error.status === 401 ? (
                  <div className="mt-3">
                    <SignOutButton redirectUrl="/sign-in">
                      <Button size="sm">Sign in again</Button>
                    </SignOutButton>
                  </div>
                ) : null}
              </div>
            ) : (
              <Suspense fallback={<ShellSkeleton />}>{children}</Suspense>
            )}
          </main>
        </div>
        <NavBar onAdd={() => openCreate()} />
        <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent title="Menu" className="lg:hidden">
            <PhoneMenu onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Dialog>
      </div>
    </MenuContext.Provider>
  );
}

/** Desktop navigation. */
function Sidebar({ onAdd }: { onAdd: () => void }) {
  const { pathname } = useLocation();
  const features = useMe().data?.settings.features;
  const link = (item: NavItem) => {
    const active = isActive(pathname, item.href);
    return (
      <li key={item.href}>
        <Link
          to={item.href}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'flex h-9 items-center gap-3 rounded-full px-3.5 transition-colors',
            active ? 'bg-soft font-semibold text-ink' : 'text-muted hover:text-ink',
          )}
        >
          <Icon name={item.icon} size={18} />
          {item.label}
        </Link>
      </li>
    );
  };
  return (
    <aside
      aria-label="Main navigation"
      className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r px-4 pt-7 pb-5 lg:flex"
    >
      <Link to="/" className="mx-3.5 self-start rounded-sm">
        <Logo height={22} />
      </Link>
      <Button variant="primary" className="mt-7" onClick={onAdd} title="Add (press N)">
        <Icon name="plus" size={18} />
        Add
      </Button>
      <nav className="mt-5 flex-1 overflow-y-auto">
        <ul className="flex flex-col gap-0.5">{visibleItems(MAIN_NAV, features).map(link)}</ul>
        {MENU_NAV.filter((s) => s !== APP_NAV).map((section) => {
          const items = visibleItems(section.items, features);
          return items.length ? (
            <div key={section.title} className="mt-4">
              <p className="section-label px-3.5 pb-1.5">{section.title}</p>
              <ul className="flex flex-col gap-0.5">{items.map(link)}</ul>
            </div>
          ) : null;
        })}
      </nav>
      <ul className="mt-3 flex flex-col gap-0.5">{APP_NAV.items.map(link)}</ul>
      <div className="mt-2 flex h-9 items-center gap-2 pl-3">
        <UserButton />
        <InstallAndroidDialog
          trigger={
            <Button variant="ghost" size="sm" className="ml-auto">
              <Icon name="smartphone" size={16} />
              Android app
            </Button>
          }
        />
      </div>
    </aside>
  );
}

/** Phone navigation: a floating bar with Add in the middle, as in the mobile app. */
function NavBar({ onAdd }: { onAdd: () => void }) {
  const { pathname } = useLocation();
  const tabs = visibleItems(MAIN_NAV, useMe().data?.settings.features);
  const tab = (item: NavItem) => {
    const active = isActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        to={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] leading-[15px] tracking-[-0.02em]',
          active ? 'bg-soft font-semibold text-ink' : 'text-muted',
        )}
      >
        <Icon name={item.icon} size={20} />
        {item.label}
      </Link>
    );
  };
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-3.5 bottom-[max(20px,calc(env(safe-area-inset-bottom)+8px))] z-40 mx-auto flex h-16 max-w-md items-center rounded-full border bg-card px-1.5 shadow-popover lg:hidden"
    >
      <div className="flex min-w-0 flex-1">{tabs.slice(0, 2).map(tab)}</div>
      <button
        type="button"
        onClick={onAdd}
        aria-label="Add"
        className="mx-1.5 flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent text-accent-ink transition-colors hover:bg-accent-hover"
      >
        <Icon name="plus" size={22} />
      </button>
      <div className="flex min-w-0 flex-1">{tabs.slice(2).map(tab)}</div>
    </nav>
  );
}

/** Everything that isn't in the bar. */
function PhoneMenu({ onNavigate }: { onNavigate: () => void }) {
  const features = useMe().data?.settings.features;
  return (
    <>
      <nav aria-label="Menu" className="mt-2 flex flex-col gap-5">
        {MENU_NAV.map((section) => {
          const items = visibleItems(section.items, features);
          return items.length ? (
            <div key={section.title}>
              <h2 className="font-semibold">{section.title}</h2>
              <ul>
                {items.map((item) => (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      onClick={onNavigate}
                      className="flex min-h-14 items-center gap-3 py-2"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-soft">
                        <Icon name={item.icon} size={18} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{item.label}</span>
                        <span className="block text-[12px] leading-4 text-muted">
                          {item.description}
                        </span>
                      </span>
                      <Icon name="chevronRight" size={16} className="text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null;
        })}
      </nav>
      <div className="mt-auto flex flex-col items-center gap-2.5 pt-8 text-[12px] text-muted">
        <div className="mb-2 flex items-center gap-3">
          <UserButton />
          <InstallAndroidDialog
            trigger={
              <Button size="sm">
                <Icon name="smartphone" size={16} />
                Get the Android app
              </Button>
            }
          />
        </div>
        <span className="flex size-14 items-center justify-center rounded-input bg-ink text-canvas">
          <Logo kind="mark" height={20} accent />
        </span>
        {TAGLINE}
      </div>
    </>
  );
}

function DemoBanner() {
  const api = useApi();
  const qc = useQueryClient();
  const clear = useMutation({
    mutationFn: () => api.demo.clear(),
    onSuccess: async () => {
      await qc.invalidateQueries();
      toast.success('Demo data removed');
    },
  });
  return (
    <div className="mx-auto w-full max-w-[1080px] px-4 pt-3 sm:px-6 lg:px-10 lg:pt-5">
      <div
        role="status"
        className="flex h-11 items-center justify-between gap-3 rounded-full bg-ink pr-1.5 pl-4 text-canvas"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-accent" />
          <span className="shrink-0 font-semibold">Demo data</span>
          <span className="truncate text-[12px] text-on-dark">Not your real money</span>
        </span>
        <button
          type="button"
          disabled={clear.isPending}
          onClick={() => clear.mutate()}
          className="h-8 shrink-0 cursor-pointer rounded-full px-3 font-semibold text-accent hover:bg-canvas/15"
        >
          {clear.isPending ? 'Removing…' : 'Remove'}
        </button>
      </div>
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-9 w-56" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-12" />
        ))}
      </div>
    </div>
  );
}

function PrivateInstanceScreen() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md rounded-card-lg bg-card p-8 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-soft">
          <Icon name="lock" size={22} />
        </div>
        <Logo className="mx-auto mt-5" />
        <h1 className="mt-4 text-[18px] leading-6 font-semibold">
          This Money Money instance is private
        </h1>
        <p className="mt-2 text-sm text-muted">
          You&apos;re signed in, but this account isn&apos;t the owner of this instance, so no
          financial data can be shown. Sign out and use the owner account.
        </p>
        <div className="mt-6 flex justify-center">
          <SignOutButton redirectUrl="/sign-in">
            <Button variant="secondary">
              <Icon name="logOut" size={16} />
              Sign out
            </Button>
          </SignOutButton>
        </div>
      </div>
    </main>
  );
}
