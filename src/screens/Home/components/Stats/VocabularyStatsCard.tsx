import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { useDashboardStats } from '@/services/analytics/useAnalytics';

import { HomeIcon } from '../HomeIcon';
import { HomeSection } from '../HomeSection';

type VocabularyStatsCardProps = {
  readonly learnedCount?: number;
  readonly learningCount?: number;
  readonly masteredCount?: number;
  readonly onPressDetail?: () => void;
  readonly reviewCount?: number;
};

export function VocabularyStatsCard({
  learnedCount = undefined,
  learningCount = undefined,
  masteredCount = undefined,
  onPressDetail = undefined,
  reviewCount = undefined,
}: VocabularyStatsCardProps) {
  const { colors, fonts, layout } = useTheme();
  const { data, isError } = useDashboardStats();
  const stats = data?.vocabularyStats;
  const missing = isError ? 'Lỗi tải' : data ? 'Chưa có' : 'Đang tải…';
  const items = [
    {
      count: learnedCount ?? stats?.learnedCount,
      icon: 'book',
      ink: colors.blueAccent,
      label: 'Đã học',
      tint: colors.blueTint,
    },
    {
      count: masteredCount ?? stats?.masteredCount,
      icon: 'done',
      ink: colors.greenAccent,
      label: 'Đã thuộc',
      tint: colors.greenTint,
    },
    {
      count: learningCount ?? stats?.learningCount,
      icon: 'repeat',
      ink: colors.orange,
      label: 'Đang học',
      tint: colors.orangeLight,
    },
    {
      count: reviewCount ?? stats?.reviewCount,
      icon: 'target',
      ink: colors.violet,
      label: 'Cần ôn',
      tint: colors.violetLight,
    },
  ] as const;
  return (
    <HomeSection
      action="Xem chi tiết"
      actionLabel="Xem chi tiết thống kê từ vựng"
      icon="bars"
      onPress={onPressDetail}
      title="Thống kê từ vựng"
    >
      <View style={[layout.row, layout.wrap, { gap: 8 }]}>
        {items.map(({ count, icon, ink, label, tint }) => (
          <View
            key={label}
            style={[
              layout.row,
              layout.itemsCenter,
              {
                backgroundColor: tint,
                borderRadius: 12,
                flexBasis: '45%',
                flexGrow: 1,
                gap: 14,
                minHeight: 54,
                paddingHorizontal: 12,
                paddingVertical: 6,
              },
            ]}
          >
            <HomeIcon color={ink} name={icon} size={28} />
            <View style={layout.flex_1}>
              <Text
                style={[
                  fonts.ink,
                  fonts.weight_800,
                  { fontSize: 17, lineHeight: 22 },
                ]}
              >
                {count === undefined
                  ? missing
                  : `${count.toLocaleString('vi-VN')} từ`}
              </Text>
              <Text style={[fonts.inkMuted, { fontSize: 14, lineHeight: 19 }]}>
                {label}
              </Text>
            </View>
          </View>
        ))}
      </View>
      {!onPressDetail && (
        <Text
          style={[
            fonts.inkMuted,
            { fontSize: 12, lineHeight: 18, marginTop: 12 },
          ]}
        >
          Đã học gồm các từ đã ôn hoặc tập viết có ghi nhận. Đã thuộc là những
          từ bạn chọn “Đã nhớ”. Cần ôn là những từ chọn “Chưa nhớ” trong nhóm
          Đang học.
        </Text>
      )}
    </HomeSection>
  );
}

export default VocabularyStatsCard;
