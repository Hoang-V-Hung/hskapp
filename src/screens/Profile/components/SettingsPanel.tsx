import type { PropsWithChildren } from 'react';

import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { StudyIcon, type StudyIconName } from '@/components/atoms/StudyIcon';

type Props = PropsWithChildren<{
  readonly description?: string;
  readonly highlighted?: boolean;
  readonly icon: StudyIconName;
  readonly title: string;
}>;

export function SettingsPanel({
  children = undefined,
  description = undefined,
  highlighted = false,
  icon,
  title,
}: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <View
      style={[
        backgrounds.white,
        {
          borderColor: colors.panelBorder,
          borderRadius: 15,
          borderWidth: 1,
          elevation: 2,
          shadowColor: colors.primaryAction,
          shadowOffset: { height: 3, width: 0 },
          shadowOpacity: 0.055,
          shadowRadius: 7,
        },
      ]}
    >
      <View
        style={[
          layout.row,
          layout.itemsStart,
          { gap: 12, paddingHorizontal: 14, paddingTop: 12 },
          highlighted && [
            backgrounds.blueTint,
            {
              borderTopLeftRadius: 14,
              borderTopRightRadius: 14,
              paddingBottom: 13,
            },
          ],
        ]}
      >
        <StudyIcon name={icon} size={26} />
        <View style={[layout.flex_1, { gap: 2 }]}>
          <Text
            accessibilityRole="header"
            style={[
              fonts.ink,
              fonts.weight_800,
              { fontSize: 18, letterSpacing: -0.2, lineHeight: 23 },
            ]}
          >
            {title}
          </Text>
          {description ? (
            <Text style={[fonts.inkMuted, { fontSize: 13, lineHeight: 17 }]}>
              {description}
            </Text>
          ) : undefined}
        </View>
      </View>
      <View style={{ paddingBottom: 13, paddingHorizontal: 14 }}>
        {children}
      </View>
    </View>
  );
}
