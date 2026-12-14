import type { PropsWithChildren } from 'react';

import {
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

import { useTheme } from '@/theme';

import { StudyIcon, type StudyIconName } from '@/components/atoms/StudyIcon';

const compactWidth = 360;

type SectionProps = PropsWithChildren<{
  readonly action?: string;
  readonly actionLabel?: string;
  readonly dense?: boolean;
  readonly icon: StudyIconName;
  readonly onPress?: () => void;
  readonly title: string;
}>;

export default function SectionCard({
  action = 'Xem tất cả',
  actionLabel = undefined,
  children = undefined,
  dense = false,
  icon,
  onPress = undefined,
  title,
}: SectionProps) {
  const { components, fonts, layout } = useTheme();
  const compact = useWindowDimensions().width < compactWidth;
  return (
    <View
      style={[
        components.sectionPanel,
        dense
          ? { padding: 9 }
          : [components.statisticsPanel, { gap: 13, padding: 11 }],
      ]}
    >
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          dense
            ? { gap: 8, marginBottom: 8 }
            : { gap: 10, paddingHorizontal: 3 },
        ]}
      >
        <SectionIcon dense={dense} name={icon} />
        <Text
          accessibilityRole="header"
          adjustsFontSizeToFit={dense}
          minimumFontScale={0.84}
          numberOfLines={dense ? 2 : undefined}
          style={[
            components.sectionTitle,
            !dense && {
              fontSize: 18,
              includeFontPadding: true,
              lineHeight: 23,
            },
            layout.flex_1,
            compact && (dense ? { fontSize: 15 } : fonts.size_16),
          ]}
        >
          {title}
        </Text>
        {onPress ? (
          <TouchableOpacity
            accessibilityLabel={actionLabel ?? action}
            accessibilityRole="button"
            hitSlop={6}
            onPress={onPress}
            style={[layout.justifyCenter, { minHeight: 32 }]}
          >
            <Text
              style={[
                fonts.primaryAction,
                fonts.weight_700,
                { fontSize: 13 },
                compact && fonts.size_12,
              ]}
            >
              {action}
            </Text>
          </TouchableOpacity>
        ) : undefined}
      </View>
      {children}
    </View>
  );
}

export function SectionIcon({
  dense = false,
  name,
}: {
  readonly dense?: boolean;
  readonly name: StudyIconName;
}) {
  const { backgrounds, colors, layout } = useTheme();
  const trophy = name === 'trophy';
  return (
    <View
      style={[
        layout.itemsCenter,
        layout.justifyCenter,
        trophy ? backgrounds.amberLight : backgrounds.blueTint,
        dense
          ? { borderRadius: 10, height: 30, width: 31 }
          : { borderRadius: 20, height: 40, width: 40 },
      ]}
    >
      <StudyIcon
        color={trophy ? colors.amber : colors.blueAccent}
        name={name}
        size={22}
      />
    </View>
  );
}
