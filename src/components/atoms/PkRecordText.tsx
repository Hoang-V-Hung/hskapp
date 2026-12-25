import type { PkRecord } from '@/services/leaderboard';

import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

const outcomes = [
  { color: 'rankWin', field: 'wins', label: 'thắng' },
  { color: 'rankLoss', field: 'losses', label: 'thua' },
  { color: 'inkMuted', field: 'draws', label: 'hòa' },
] as const;

export function PkRecordLegend() {
  const { backgrounds, fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.row,
        layout.wrap,
        layout.justifyCenter,
        { columnGap: 18, rowGap: 4 },
      ]}
    >
      {outcomes.map(({ color, field, label }) => (
        <View key={field} style={[layout.row, layout.itemsCenter, { gap: 5 }]}>
          <View
            style={[
              backgrounds[color],
              { borderRadius: 4, height: 8, width: 8 },
            ]}
          />
          <Text style={[fonts[color], fonts.weight_700, { fontSize: 13 }]}>
            Trận {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function PkRecordText({
  isViewer = false,
  record,
}: {
  readonly isViewer?: boolean;
  readonly record: PkRecord;
}) {
  const { fonts } = useTheme();
  const description = outcomes
    .map(({ field, label }) => `${record[field]} trận ${label}`)
    .join(', ');
  return (
    <Text
      accessibilityLabel={isViewer ? `Bạn, ${description}` : description}
      adjustsFontSizeToFit
      numberOfLines={1}
      style={[
        fonts.inkMuted,
        { fontSize: 14, fontVariant: ['tabular-nums'], maxWidth: '100%' },
      ]}
    >
      {isViewer ? <Text style={fonts.primaryAction}>Bạn · </Text> : undefined}
      {outcomes.map(({ color, field }, index) => (
        <Text key={field}>
          {index > 0 ? '/' : ''}
          <Text style={[fonts[color], fonts.weight_800]}>{record[field]}</Text>
        </Text>
      ))}
    </Text>
  );
}
