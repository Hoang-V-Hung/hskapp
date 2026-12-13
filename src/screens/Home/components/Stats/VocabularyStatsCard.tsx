import { Text } from 'react-native';

import { useTheme } from '@/theme';

import {
  VocabularyStatsGrid,
  vocabularyStatsIcon,
} from '@/components/molecules/VocabularyStatsGrid';

import { useDashboardStats } from '@/services/analytics/useAnalytics';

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
  const { fonts } = useTheme();
  const { data, isError } = useDashboardStats();
  const stats = data?.vocabularyStats;
  const missing = isError ? 'Lỗi tải' : data ? 'Chưa có' : 'Đang tải…';
  return (
    <HomeSection
      action="Xem chi tiết"
      actionLabel="Xem chi tiết thống kê từ vựng"
      icon={vocabularyStatsIcon}
      onPress={onPressDetail}
      title="Thống kê từ vựng"
    >
      <VocabularyStatsGrid
        missing={missing}
        stats={{
          learnedCount: learnedCount ?? stats?.learnedCount,
          learningCount: learningCount ?? stats?.learningCount,
          masteredCount: masteredCount ?? stats?.masteredCount,
          reviewCount: reviewCount ?? stats?.reviewCount,
        }}
      />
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
