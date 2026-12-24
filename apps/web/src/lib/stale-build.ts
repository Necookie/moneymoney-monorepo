const KEY = 'mm.staleBuildReload';
const ONCE_PER_MS = 60_000;

/** True when it's worth reloading: online, and we haven't just tried. */
function mayReload(): boolean {
  if (!navigator.onLine) return false;
  try {
    const last = Number(window.sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < ONCE_PER_MS) return false;
    window.sessionStorage.setItem(KEY, String(Date.now()));
    return true;
  } catch {
    return false; // Without storage there is no way to tell a first reload from a loop.
  }
}

/**
 * Load a page the user is opening. A tab left open across a deploy asks for a file that no longer
 * exists: reload once to get the new build. If that doesn't help, the error is shown.
 */
export function loadOrReload<T>(load: () => Promise<T>): Promise<T> {
  return load().catch((err: unknown) => {
    if (!mayReload()) throw err;
    window.location.reload();
    return new Promise<T>(() => undefined);
  });
}
