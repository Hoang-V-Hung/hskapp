import type { PropsWithChildren } from 'react';

import { Switch, Text, View } from 'react-native';

import { useTheme } from '@/theme';

type Props = PropsWithChildren<{
  readonly label: string;
  readonly onValueChange: (value: boolean) => void;
  readonly value: boolean;
}>;

export function SettingsSwitchRow({
  children = undefined,
  label,
  onValueChange,
  value,
}: Props) {
  const { colors, fonts, layout } = useTheme();
  return (
    <>
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          { gap: 12, marginBottom: 3, marginTop: 8, minHeight: 44 },
        ]}
      >
        <Text
          style={[
            layout.flex_1,
            fonts.ink,
            fonts.weight_700,
            { fontSize: 16, lineHeight: 20, minWidth: 0 },
          ]}
        >
          {label}
        </Text>
        <Switch
          accessibilityLabel={label}
          accessibilityRole="switch"
          accessibilityState={{ checked: value }}
          ios_backgroundColor={colors.fieldBorder}
          onValueChange={onValueChange}
          style={{ flexShrink: 0 }}
          thumbColor={colors.white}
          trackColor={{ false: colors.fieldBorder, true: colors.primary }}
          value={value}
        />
      </View>
      <Text style={[fonts.inkMuted, { fontSize: 13, lineHeight: 18 }]}>
        {children}
      </Text>
    </>
  );
}
