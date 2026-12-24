import type { Category } from '@mm/api-client';
import type { CategoryKind } from '@mm/types';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { errorMessage, getApi } from '@/lib/api';
import { categoryIcon } from '@/lib/entryIcons';
import { syncNow } from '@/lib/sync/runtime';
import { Icon, type IconName } from '../Icon';
import { Button, Field, Sheet, Text } from '../ui';

function Tile({
  icon,
  label,
  selected,
  onPress,
}: {
  icon: IconName;
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      className={`flex-1 items-center justify-center gap-1.5 rounded-input border-2 px-1 active:opacity-60 ${selected ? 'border-ink bg-card' : 'border-soft bg-soft'}`}
      style={{ height: 72 }}
    >
      <Icon name={icon} size={20} />
      <Text
        weight={selected ? 'semibold' : 'regular'}
        className="text-center text-xs"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        maxFontSizeMultiplier={1.2}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Names that don't fit a quarter of the screen: "Food & Dining" → "Food". */
const shortName = (name: string) => name.replace(/ & .*$/, '').replace(/^Other .*$/, 'Other');

/** The three categories used most, plus a way to all of them. */
export function CategoryTiles({
  categories,
  frequent,
  value,
  onChange,
  onMore,
}: {
  categories: Category[];
  /** Category ids, most used first. */
  frequent: readonly string[];
  value: string | null;
  onChange: (id: string | null) => void;
  onMore: () => void;
}) {
  const rank = (c: Category) => {
    const i = frequent.indexOf(c.id);
    return i === -1 ? frequent.length : i;
  };
  const tiles = [...categories].sort((a, b) => rank(a) - rank(b)).slice(0, 3);
  // A choice made in the full list takes the last tile, so it is always visible.
  const chosen = categories.find((c) => c.id === value);
  if (chosen && !tiles.includes(chosen)) tiles[tiles.length - 1] = chosen;
  return (
    <View className="flex-row gap-2">
      {tiles.map((c) => (
        <Tile
          key={c.id}
          icon={categoryIcon(c)}
          label={shortName(c.name)}
          selected={c.id === value}
          onPress={() => onChange(c.id === value ? null : c.id)}
        />
      ))}
      <Tile icon="ellipsis" label="More" onPress={onMore} />
    </View>
  );
}

function NewCategory({ kind, onCreated }: { kind: CategoryKind; onCreated: (id: string) => void }) {
  const [name, setName] = useState('');
  const create = useMutation({
    mutationFn: async () => {
      if (!name.trim()) throw new Error('Name the category.');
      return getApi().categories.create({ name: name.trim(), kind });
    },
    onSuccess: async (category) => {
      await syncNow({ force: true }).catch(() => undefined);
      onCreated(category.id);
    },
  });
  return (
    <View className="gap-3">
      <Field
        autoFocus
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder={kind === 'income' ? 'e.g. Tutoring' : 'e.g. Pets'}
        maxLength={120}
        error={create.error ? errorMessage(create.error) : null}
        hint="Needs a connection."
        returnKeyType="done"
        onSubmitEditing={() => create.mutate()}
      />
      <Button label="Add category" loading={create.isPending} onPress={() => create.mutate()} />
    </View>
  );
}

/** Every category of a kind in a grid, with "None" and "New category". */
export function CategorySheet({
  visible,
  onClose,
  categories,
  kind,
  value,
  onChange,
}: {
  visible: boolean;
  onClose: () => void;
  categories: Category[];
  kind: CategoryKind;
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const [adding, setAdding] = useState(false);
  const close = () => {
    setAdding(false);
    onClose();
  };
  const pick = (id: string | null) => {
    onChange(id);
    close();
  };
  const cells: (Category | 'none' | 'blank')[] = [...categories, 'none'];
  while (cells.length % 4) cells.push('blank');
  const rows = Array.from({ length: cells.length / 4 }, (_, i) => cells.slice(i * 4, i * 4 + 4));
  return (
    <Sheet visible={visible} onClose={close} title={adding ? 'New category' : 'Category'}>
      {adding ? (
        <NewCategory kind={kind} onCreated={pick} />
      ) : (
        <>
          <View className="gap-2">
            {rows.map((row, i) => (
              <View key={i} className="flex-row gap-2">
                {row.map((cell, j) =>
                  cell === 'blank' ? (
                    <View key={`blank${j}`} className="flex-1 border-2 border-transparent px-1" />
                  ) : cell === 'none' ? (
                    <Tile
                      key="none"
                      icon="minus"
                      label="None"
                      selected={value === null}
                      onPress={() => pick(null)}
                    />
                  ) : (
                    <Tile
                      key={cell.id}
                      icon={categoryIcon(cell)}
                      label={shortName(cell.name)}
                      selected={cell.id === value}
                      onPress={() => pick(cell.id)}
                    />
                  ),
                )}
              </View>
            ))}
          </View>
          <Button
            label="New category"
            variant="secondary"
            icon="plus"
            onPress={() => setAdding(true)}
          />
        </>
      )}
    </Sheet>
  );
}
