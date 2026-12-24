import { addDays } from '@mm/finance-engine';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { today } from '@/lib/format';
import { MonthCalendar } from '../pickers';
import { Chip, Sheet } from '../ui';

/** Date of an entry: today and yesterday in one tap, any other day from the calendar. */
export function DateSheet({
  visible,
  onClose,
  value,
  onChange,
}: {
  visible: boolean;
  onClose: () => void;
  value: string;
  onChange: (date: string) => void;
}) {
  const [month, setMonth] = useState(value);
  useEffect(() => {
    if (visible) setMonth(value);
  }, [visible, value]);
  const t = today();
  const pick = (date: string) => {
    onChange(date);
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Date">
      <View className="flex-row gap-2">
        <Chip label="Today" selected={value === t} onPress={() => pick(t)} />
        <Chip
          label="Yesterday"
          selected={value === addDays(t, -1)}
          onPress={() => pick(addDays(t, -1))}
        />
      </View>
      <MonthCalendar month={month} onMonthChange={setMonth} selected={value} onSelect={pick} />
    </Sheet>
  );
}
