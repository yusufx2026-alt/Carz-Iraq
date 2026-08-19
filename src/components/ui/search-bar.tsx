import { Search, X } from 'lucide-react-native';
import { Pressable, TextInput, View } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';
import { cn } from '@/utils/cn';

import { Text } from './text';

export interface SearchBarProps {
  placeholder: string;
  value?: string;
  onChangeText?: (text: string) => void;
  onSubmitEditing?: () => void;
  onClear?: () => void;
  /** Accessible name for the clear (X) button -- a UI primitive doesn't self-translate (see Select's own placeholder default), so callers pass their own localized string. */
  clearAccessibilityLabel?: string;
  /** Whole bar becomes a Pressable entry point instead of a real input -- Home's search bar opens Explore rather than typing in place. Ignored once onChangeText is provided. */
  onPress?: () => void;
  autoFocus?: boolean;
  className?: string;
}

export function SearchBar({
  placeholder,
  value,
  onChangeText,
  onSubmitEditing,
  onClear,
  clearAccessibilityLabel = 'Clear',
  onPress,
  autoFocus,
  className,
}: SearchBarProps) {
  const mutedColor = useThemeColor('mutedForeground');
  const isEntryPoint = !onChangeText && !!onPress;

  const content = (
    <View
      className={cn(
        'h-12 flex-row items-center gap-2.5 rounded-xl border border-input bg-card px-4',
        className,
      )}
    >
      <Search size={18} color={mutedColor} />
      {isEntryPoint ? (
        <Text variant="caption" className="flex-1">
          {placeholder}
        </Text>
      ) : (
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor={mutedColor}
          autoFocus={autoFocus}
          returnKeyType="search"
          className="flex-1 text-base text-foreground"
          accessibilityLabel={placeholder}
        />
      )}
      {!isEntryPoint && !!value && onClear && (
        <Pressable
          onPress={onClear}
          accessibilityRole="button"
          accessibilityLabel={clearAccessibilityLabel}
        >
          <X size={16} color={mutedColor} />
        </Pressable>
      )}
    </View>
  );

  if (isEntryPoint) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={placeholder}>
        {content}
      </Pressable>
    );
  }

  return content;
}
