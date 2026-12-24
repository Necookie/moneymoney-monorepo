import type { Transaction, TransactionPage } from '@mm/api-client';
import { formatDate, formatMoney } from '@mm/finance-engine';
import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ui/dialog';
import { useApi } from '@/lib/api';
import { TRANSACTION_TYPE_LABEL } from '@/lib/format';
import { invalidateFinancial, qk } from '@/lib/queries';
import { newId } from '@/lib/utils';

/**
 * Deletes an entry right away and offers to put it back. Entries that settled a planned item ask
 * first instead: a copy could not be tied to that item again.
 */
export function useDeleteEntry() {
  const api = useApi();
  const qc = useQueryClient();
  const [confirming, setConfirming] = useState<Transaction | null>(null);

  const putBack = useMutation({
    mutationFn: (tx: Transaction) =>
      api.transactions.create({
        id: newId(),
        type: tx.type,
        amount: tx.amount,
        accountId: tx.accountId,
        counterAccountId: tx.counterAccountId,
        categoryId: tx.categoryId,
        occurredOn: tx.occurredOn,
        description: tx.description,
        notes: tx.notes,
        tags: tx.tags,
      }),
    onSettled: () => invalidateFinancial(qc),
  });

  const remove = useMutation({
    mutationFn: (tx: Transaction) => api.transactions.remove(tx.id),
    onMutate: async (tx) => {
      await qc.cancelQueries({ queryKey: qk.transactions });
      const snapshot = qc.getQueriesData<InfiniteData<TransactionPage>>({
        queryKey: ['transactions', 'list'],
      });
      qc.setQueriesData<InfiniteData<TransactionPage>>(
        { queryKey: ['transactions', 'list'] },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((p) => ({ ...p, items: p.items.filter((t) => t.id !== tx.id) })),
          },
      );
      return { snapshot };
    },
    onError: (_e, _tx, ctx) => ctx?.snapshot.forEach(([key, data]) => qc.setQueryData(key, data)),
    onSuccess: (_r, tx) =>
      toast(
        `${TRANSACTION_TYPE_LABEL[tx.type]} deleted`,
        tx.scheduledEventId
          ? undefined
          : { action: { label: 'Put back', onClick: () => putBack.mutate(tx) } },
      ),
    onSettled: () => invalidateFinancial(qc),
  });

  return {
    deleteEntry: (tx: Transaction) => (tx.scheduledEventId ? setConfirming(tx) : remove.mutate(tx)),
    confirmDialog: (
      <ConfirmDialog
        open={!!confirming}
        onOpenChange={(o) => !o && setConfirming(null)}
        title="Delete this entry?"
        description={
          confirming
            ? `${TRANSACTION_TYPE_LABEL[confirming.type]} of ${formatMoney(confirming.amount)} on ${formatDate(confirming.occurredOn)}. It came from a planned item, so it can't be put back afterwards.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (confirming) remove.mutate(confirming);
          setConfirming(null);
        }}
      />
    ),
  };
}
