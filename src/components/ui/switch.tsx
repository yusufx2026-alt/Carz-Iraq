import { Switch as RNSwitch, type SwitchProps as RNSwitchProps } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';

export type SwitchProps = Omit<RNSwitchProps, 'trackColor' | 'thumbColor'>;

/** Themed wrapper over RN's Switch -- trackColor/thumbColor are native props RN renders as platform views, not classNames NativeWind can style. */
export function Switch(props: SwitchProps) {
  const primary = useThemeColor('primary');
  const border = useThemeColor('border');
  const background = useThemeColor('background');

  return (
    <RNSwitch
      trackColor={{ false: border, true: primary }}
      thumbColor={background}
      ios_backgroundColor={border}
      {...props}
    />
  );
}
