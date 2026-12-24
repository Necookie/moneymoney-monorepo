const KEY = 'mm:last-account';

/** The account last used to add an entry on this device; null when unknown or storage is off. */
export function readLastAccount(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function rememberLastAccount(id: string): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Private windows can refuse storage; the first account is used instead.
  }
}
