import type { DashboardStatsResponse } from '@/services/analytics/types';

import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

type Props = {
  readonly compact?: boolean;
  readonly detailed?: boolean;
  readonly missing: string;
  readonly stacked?: boolean;
  readonly stats:
    Partial<NonNullable<DashboardStatsResponse['vocabularyStats']>> | undefined;
};

export const vocabularyStatsIcon = 'bars';
export const vocabularyReviewIcon = 'target';

const iconSize = { compact: 24, regular: 28 };
const vocabulary = [
  {
    color: 'blueAccent',
    icon: 'book',
    key: 'learnedCount',
    label: 'Đã học',
    tint: 'blueTint',
  },
  {
    color: 'greenAccent',
    icon: 'done',
    key: 'masteredCount',
    label: 'Đã thuộc',
    tint: 'greenTint',
  },
  {
    color: 'orange',
    icon: 'repeat',
    key: 'learningCount',
    label: 'Đang học',
    tint: 'orangeLight',
  },
  {
    color: 'violet',
    icon: vocabularyReviewIcon,
    key: 'reviewCount',
    label: 'Cần ôn',
    tint: 'violetLight',
  },
] as const;

export function VocabularyStatsGrid({
  compact = false,
  detailed = false,
  missing,
  stacked = false,
  stats,
}: Props) {
  const { colors, fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.row,
        layout.wrap,
        detailed ? { columnGap: 9, rowGap: 11 } : { gap: 8 },
      ]}
    >
      {vocabulary.map(({ color, icon, key, label, tint }) => {
        const count = stats?.[key];
        const value =
          count === undefined ? missing : `${count.toLocaleString('vi-VN')} từ`;
        return (
          <View
            accessibilityLabel={`${label}, ${value}`}
            accessible
            key={key}
            style={[
              layout.row,
              layout.itemsCenter,
              {
                backgroundColor: colors[tint],
                borderRadius: 12,
                flexBasis: stacked ? '100%' : '45%',
                flexGrow: 1,
                gap: 14,
                minHeight: 54,
                paddingHorizontal: 12,
                paddingVertical: 6,
              },
              detailed && {
                borderRadius: 11,
                minHeight: 63,
                paddingHorizontal: 15,
                paddingVertical: 7,
              },
              compact && { gap: 8, paddingHorizontal: 9 },
            ]}
          >
            <StudyIcon
              color={colors[color]}
              name={icon}
              size={compact ? iconSize.compact : iconSize.regular}
            />
            <View style={[layout.flex_1, detailed && { gap: 2 }]}>
              <Text
                style={[
                  detailed ? fonts.inkNavy : fonts.ink,
                  fonts.weight_800,
                  { fontSize: 17, lineHeight: 22 },
                ]}
              >
                {value}
              </Text>
              <Text
                style={
                  detailed
                    ? [fonts.inkNavy, { fontSize: 15, lineHeight: 20 }]
                    : [fonts.inkMuted, { fontSize: 14, lineHeight: 19 }]
                }
              >
                {label}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
