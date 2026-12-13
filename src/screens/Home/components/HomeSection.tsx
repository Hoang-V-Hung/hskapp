import type { PropsWithChildren } from 'react';

import {
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

import { useTheme } from '@/theme';

import { HomeIcon } from './HomeIcon';

const compactWidth = 360;

type SectionProps = PropsWithChildren<{
  readonly action?: string;
  readonly actionLabel?: string;
  readonly icon: 'bars' | 'book' | 'trophy';
  readonly onPress?: () => void;
  readonly title: string;
}>;

export function HomeSection({
  action = 'Xem tất cả',
  actionLabel = undefined,
  children = undefined,
  icon,
  onPress = undefined,
  title,
}: SectionProps) {
  const { backgrounds, colors, components, fonts, layout } = useTheme();
  const compact = useWindowDimensions().width < compactWidth;
  const trophy = icon === 'trophy';
  return (
    <View style={components.homePanel}>
      <View
        style={[layout.row, layout.itemsCenter, { gap: 8, marginBottom: 8 }]}
      >
        <View
          style={[
            layout.itemsCenter,
            layout.justifyCenter,
            trophy ? backgrounds.amberLight : backgrounds.blueTint,
            { borderRadius: 10, height: 30, width: 31 },
          ]}
        >
          <HomeIcon
            color={trophy ? colors.amber : colors.blueAccent}
            name={icon}
            size={22}
          />
        </View>
        <Text
          accessibilityRole="header"
          adjustsFontSizeToFit
          minimumFontScale={0.84}
          numberOfLines={2}
          style={[
            components.homeTitle,
            layout.flex_1,
            compact && { fontSize: 15 },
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
            style={[layout.row, layout.itemsCenter, { gap: 4, minHeight: 32 }]}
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
            <HomeIcon color={colors.primaryAction} name="arrow" size={15} />
          </TouchableOpacity>
        ) : undefined}
      </View>
      {children}
    </View>
  );
}
