import { Check, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';
import { cn } from '@/utils/cn';

import { BottomSheet } from './bottom-sheet';
import { Separator } from './separator';
import { Text } from './text';

export interface SelectOption<T extends string = string> {
  label: string;
  value: T;
}

export interface SelectProps<T extends string = string> {
  label?: string;
  placeholder?: string;
  value?: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  error?: string;
  sheetTitle?: string;
  disabled?: boolean;
}

/** Native platforms have no <select> -- this opens a BottomSheet list instead, which also works well for long option lists. */
export function Select<T extends string = string>({
  label,
  placeholder = 'Select…',
  value,
  options,
  onChange,
  error,
  sheetTitle,
  disabled = false,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  // Lazily mounted: a screen commonly renders several <Select>s at once (see
  // Settings' language/theme/currency trio), each owning its own <BottomSheet>
  // (an RN <Modal>). Android only reliably shows one native Modal window at a
  // time -- pre-mounting all of them (even with visible=false) at first render
  // makes every one of them refuse to open. Mounting a Select's BottomSheet
  // only once it's actually been opened keeps at most one Modal instance alive
  // at a time in the common case.
  const [hasOpened, setHasOpened] = useState(false);
  const mutedColor = useThemeColor('mutedForeground');
  const primaryColor = useThemeColor('primary');
  const selected = options.find((option) => option.value === value);

  return (
    <View className="gap-1.5">
      {label && <Text variant="label">{label}</Text>}
      <Pressable
        onPress={() => {
          setHasOpened(true);
          setOpen(true);
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        className={cn(
          'h-14 flex-row items-center justify-between rounded-2xl border border-input bg-background px-4',
          error && 'border-destructive',
          disabled && 'opacity-50',
        )}
      >
        <Text className={selected ? 'text-foreground' : 'text-muted-foreground'}>
          {selected?.label ?? placeholder}
        </Text>
        <ChevronDown size={18} color={mutedColor} />
      </Pressable>
      {error && (
        <Text variant="caption" className="text-destructive">
          {error}
        </Text>
      )}

      {hasOpened && (
        <BottomSheet visible={open} onClose={() => setOpen(false)} contentClassName="max-h-[60vh]">
          {sheetTitle && (
            <Text variant="heading" className="mb-2">
              {sheetTitle}
            </Text>
          )}
          <FlatList
            data={options}
            keyExtractor={(item) => item.value}
            ItemSeparatorComponent={() => <Separator />}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
                className="flex-row items-center justify-between py-3"
                accessibilityRole="menuitem"
              >
                <Text>{item.label}</Text>
                {item.value === value && <Check size={18} color={primaryColor} />}
              </Pressable>
            )}
          />
        </BottomSheet>
      )}
    </View>
  );
}
