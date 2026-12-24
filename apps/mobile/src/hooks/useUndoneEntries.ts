import { useCallback, useRef, useState } from 'react';
import { pickFields } from '@/lib/sync/mutations';
import { addTransaction, removeTransaction } from '@/lib/sync/runtime';
import type { LocalTransaction } from '@/lib/sync/types';

/**
 * Entries undone on this screen. Undo deletes the entry straight away (and syncs that); the copy
 * kept here only lets the user put it back while they are still looking at the list.
 */
export function useUndoneEntries() {
  const [undone, setUndone] = useState<LocalTransaction[]>([]);
  const busy = useRef(new Set<string>());

  /** Ignores a second tap on the same entry while the first is being written. */
  const once = useCallback(async (id: string, work: () => Promise<void>) => {
    if (busy.current.has(id)) return;
    busy.current.add(id);
    try {
      await work();
    } finally {
      busy.current.delete(id);
    }
  }, []);

  const undo = useCallback(
    (tx: LocalTransaction) =>
      once(tx.id, async () => {
        await removeTransaction(tx.id);
        setUndone((list) => [...list, tx]);
      }),
    [once],
  );

  /** Adds the same entry again. It gets a new id: the old one may already be deleted online. */
  const putBack = useCallback(
    (tx: LocalTransaction) =>
      once(tx.id, async () => {
        await addTransaction(pickFields(tx));
        setUndone((list) => list.filter((u) => u.id !== tx.id));
      }),
    [once],
  );

  return { undone, undo, putBack };
}
