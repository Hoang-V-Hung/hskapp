import type { ReactNode } from 'react';

import { Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

import type { StudyIconName } from '@/components/atoms/StudyIcon';
import { StudyIcon } from '@/components/atoms/StudyIcon';

const compactWidth = 360;
const gridBreakpoint = 300;
const bookBreakpoint = 270;

type Metric = { readonly label: string; readonly value: string };

export function MetricPair({
  highlight = false,
  items,
}: {
  readonly highlight?: boolean;
  readonly items: readonly [Metric, Metric];
}) {
  const { backgrounds, fonts, layout } = useTheme();
  const { stacked } = useStatsLayout();
  return (
    <View style={[!stacked && layout.row, { gap: 8 }]}>
      {items.map(({ label, value }) => (
        <View
          accessibilityLabel={`${label}, ${value}`}
          accessible
          key={label}
          style={[
            layout.itemsCenter,
            layout.justifyCenter,
            !stacked && layout.flex_1,
            highlight ? backgrounds.blueTint : backgrounds.primaryLight,
            {
              borderRadius: 10,
              gap: 2,
              minHeight: 50,
              paddingHorizontal: 4,
              paddingVertical: 5,
            },
            highlight && { minHeight: 56 },
          ]}
        >
          <Text
            style={[
              fonts.inkNavy,
              fonts.alignCenter,
              fonts.weight_500,
              { fontSize: 13, lineHeight: 17 },
            ]}
          >
            {label}
          </Text>
          <Text
            style={[
              fonts.inkNavy,
              fonts.alignCenter,
              fonts.weight_800,
              highlight
                ? { fontSize: 19, lineHeight: 24 }
                : { fontSize: 17, lineHeight: 21 },
            ]}
          >
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function StatHeading({
  icon,
  title,
}: {
  readonly icon: StudyIconName;
  readonly title: string;
}) {
  const { fonts, layout } = useTheme();
  const { compact } = useStatsLayout();
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        { gap: 10, paddingHorizontal: 3 },
      ]}
    >
      <StatIcon name={icon} />
      <Text
        accessibilityRole="header"
        style={[
          layout.flex_1,
          fonts.inkNavy,
          fonts.weight_800,
          { fontSize: 18, letterSpacing: -0.35, lineHeight: 23 },
          compact && fonts.size_16,
        ]}
      >
        {title}
      </Text>
    </View>
  );
}

export function StatIcon({ name }: { readonly name: StudyIconName }) {
  const { backgrounds, colors, layout } = useTheme();
  return (
    <View
      style={[
        layout.itemsCenter,
        layout.justifyCenter,
        backgrounds.blueTint,
        { borderRadius: 20, height: 40, width: 40 },
      ]}
    >
      <StudyIcon color={colors.blueAccent} name={name} size={22} />
    </View>
  );
}

export function StatNote({
  children,
  tinted = false,
}: {
  readonly children: ReactNode;
  readonly tinted?: boolean;
}) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.row,
        { gap: 8, paddingHorizontal: 3 },
        tinted && [
          backgrounds.primaryLight,
          { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 10 },
        ],
      ]}
    >
      <Svg
        accessible={false}
        height={16}
        style={{ marginTop: 1 }}
        viewBox="0 0 24 24"
        width={16}
      >
        <Path
          d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 9h2v6h-2Zm0-4h2v2h-2Z"
          fill={colors.infoBlue}
          fillRule="evenodd"
        />
      </Svg>
      <Text
        style={[
          layout.flex_1,
          fonts.inkMuted,
          { fontSize: 12, lineHeight: 17 },
        ]}
      >
        {children}
      </Text>
    </View>
  );
}

export function StatPanel({
  children,
  hero = false,
}: {
  readonly children: ReactNode;
  readonly hero?: boolean;
}) {
  const { backgrounds, colors } = useTheme();
  return (
    <View
      style={[
        backgrounds.white,
        {
          borderColor: colors.panelBorder,
          borderRadius: 16,
          borderWidth: 1,
          elevation: 1,

          shadowColor: colors.primaryAction,
          shadowOffset: { height: 2, width: 0 },
          shadowOpacity: 0.045,
          shadowRadius: 5,
        },
        hero ? { gap: 10 } : { gap: 13, padding: 11 },
      ]}
    >
      {children}
    </View>
  );
}

export function useStatsLayout() {
  const { fontScale, width } = useWindowDimensions();
  return {
    compact: width < compactWidth,
    showBook: width / fontScale >= bookBreakpoint,
    stacked: width / fontScale < gridBreakpoint,
  };
}
