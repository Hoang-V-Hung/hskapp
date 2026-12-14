import { Text, useWindowDimensions, View } from 'react-native';

import { useTheme } from '@/theme';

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

export function useStatsLayout() {
  const { fontScale, width } = useWindowDimensions();
  return {
    compact: width < compactWidth,
    showBook: width / fontScale >= bookBreakpoint,
    stacked: width / fontScale < gridBreakpoint,
  };
}
