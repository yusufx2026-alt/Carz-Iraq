import type { LucideIcon } from 'lucide-react-native';
import { createContext, useContext, useState } from 'react';
import { Pressable, View, type ViewProps } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';
import { cn } from '@/utils/cn';

import { Text } from './text';

interface TabsContextValue {
  value: string;
  setValue: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(componentName: string): TabsContextValue {
  const context = useContext(TabsContext);
  if (!context) throw new Error(`<${componentName}> must be used inside <Tabs>`);
  return context;
}

export interface TabsProps extends ViewProps {
  defaultValue: string;
  value?: string;
  onValueChange?: (value: string) => void;
}

export function Tabs({
  defaultValue,
  value: controlledValue,
  onValueChange,
  children,
  ...props
}: TabsProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const value = controlledValue ?? uncontrolledValue;

  const setValue = (next: string) => {
    setUncontrolledValue(next);
    onValueChange?.(next);
  };

  return (
    <TabsContext.Provider value={{ value, setValue }}>
      <View {...props}>{children}</View>
    </TabsContext.Provider>
  );
}

export function TabsList({ className, ...props }: ViewProps) {
  return <View className={cn('flex-row rounded-full bg-secondary p-1', className)} {...props} />;
}

export function TabsTrigger({
  value,
  label,
  icon: Icon,
}: {
  value: string;
  label: string;
  icon?: LucideIcon;
}) {
  const { value: activeValue, setValue } = useTabsContext('TabsTrigger');
  const isActive = activeValue === value;
  const activeColor = useThemeColor('primaryForeground');
  const inactiveColor = useThemeColor('mutedForeground');

  return (
    <Pressable
      onPress={() => setValue(value)}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
      className={cn(
        'flex-1 flex-row items-center justify-center gap-1.5 rounded-full py-2',
        isActive && 'bg-primary',
      )}
    >
      {Icon && <Icon size={15} color={isActive ? activeColor : inactiveColor} />}
      <Text
        className={cn(
          'text-sm font-medium',
          isActive ? 'text-primary-foreground' : 'text-muted-foreground',
        )}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function TabsContent({ value, children }: { value: string; children: React.ReactNode }) {
  const { value: activeValue } = useTabsContext('TabsContent');
  if (activeValue !== value) return null;
  return <View className="mt-3">{children}</View>;
}
