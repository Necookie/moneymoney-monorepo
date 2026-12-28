import type { Category } from '@mm/api-client';
import type { CategoryKind } from '@mm/types';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { IconChoice } from '@/components/IconChoice';
import { Screen } from '@/components/Screen';
import {
  Button,
  EmptyState,
  Field,
  ListRow,
  SectionTitle,
  Segmented,
  Sheet,
  Skeleton,
  Text,
} from '@/components/ui';
import { useLocalCategories } from '@/hooks/useLocalData';
import { errorMessage, getApi } from '@/lib/api';
import { categoryIcon } from '@/lib/entryIcons';
import { syncNow } from '@/lib/sync/runtime';
import { showToast } from '@/lib/toast';

/** Add, rename, archive and choose icons for categories. */
export default function CategoriesScreen() {
  const [kind, setKind] = useState<CategoryKind>('expense');
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const categories = useLocalCategories();
  const all = (categories.data ?? []).filter((c) => c.kind === kind);
  const open = all.filter((c) => !c.archived);
  const archived = all.filter((c) => c.archived);
  const row = (c: Category) => (
    <ListRow key={c.id} icon={categoryIcon(c)} title={c.name} onPress={() => setEditing(c)} />
  );
  return (
    <Screen title="Categories" close>
      <Segmented
        options={[
          { value: 'expense', label: 'Expenses' },
          { value: 'income', label: 'Income' },
        ]}
        value={kind}
        onChange={setKind}
      />
      {categories.data ? <View>{open.map(row)}</View> : <Skeleton className="h-64 w-full" />}
      {categories.data && !open.length ? (
        <EmptyState icon="tag" title="No categories yet" body="Add one to sort your entries." />
      ) : null}
      <Button
        label="New category"
        variant="secondary"
        icon="plus"
        onPress={() => setEditing('new')}
      />
      {archived.length ? (
        <View>
          <SectionTitle>Archived</SectionTitle>
          {archived.map(row)}
        </View>
      ) : null}
      {editing ? (
        <CategorySheet
          category={editing === 'new' ? null : editing}
          kind={kind}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </Screen>
  );
}

function CategorySheet({
  category,
  kind,
  onClose,
}: {
  category: Category | null;
  kind: CategoryKind;
  onClose: () => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState<string | null>(category?.icon ?? null);
  const finish = async (message: string) => {
    await syncNow({ force: true }).catch(() => undefined);
    onClose();
    showToast({ message });
  };
  const save = useMutation({
    mutationFn: async () => {
      const values = { name: name.trim(), icon };
      if (!values.name) throw new Error('Name the category.');
      return category
        ? getApi().categories.update(category.id, values)
        : getApi().categories.create({ ...values, kind });
    },
    onSuccess: () => finish(category ? 'Category saved' : 'Category added'),
  });
  const archive = useMutation({
    mutationFn: async (c: Category) => getApi().categories.update(c.id, { archived: !c.archived }),
    onSuccess: (c) => finish(c.archived ? 'Category archived' : 'Category restored'),
  });
  const error = save.error ?? archive.error;
  return (
    <Sheet visible onClose={onClose} title={category ? 'Edit category' : 'New category'}>
      <Field label="Name" value={name} onChangeText={setName} maxLength={120} />
      <IconChoice value={icon} onChange={setIcon} />
      {error ? <Text className="text-sm text-negative">{errorMessage(error)}</Text> : null}
      <Button
        label={category ? 'Save changes' : 'Add category'}
        loading={save.isPending}
        onPress={() => save.mutate()}
      />
      {category ? (
        <>
          <Button
            label={category.archived ? 'Restore category' : 'Archive category'}
            variant="secondary"
            loading={archive.isPending}
            onPress={() => archive.mutate(category)}
          />
          <Text className="text-xs text-muted">
            Archived categories stay on past entries but can&apos;t be chosen for new ones.
          </Text>
        </>
      ) : null}
    </Sheet>
  );
}
