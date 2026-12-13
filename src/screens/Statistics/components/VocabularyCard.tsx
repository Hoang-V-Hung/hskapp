import type { DashboardStatsResponse } from '@/services/analytics/types';

import {
  VocabularyStatsGrid,
  vocabularyStatsIcon,
} from '@/components/molecules/VocabularyStatsGrid';

import {
  StatHeading,
  StatNote,
  StatPanel,
  useStatsLayout,
} from './StatisticsUI';

type Props = {
  readonly dataStatus: string | undefined;
  readonly stats: DashboardStatsResponse['vocabularyStats'];
};

export function VocabularyCard({ dataStatus, stats }: Props) {
  const { compact, stacked } = useStatsLayout();
  return (
    <StatPanel>
      <StatHeading
        icon={vocabularyStatsIcon}
        title="Thống kê học tập từ vựng"
      />
      <VocabularyStatsGrid
        compact={compact}
        detailed
        missing={dataStatus ?? 'Chưa có'}
        stacked={stacked}
        stats={dataStatus ? undefined : stats}
      />
      <StatNote tinted>
        Đã học gồm các từ đã ôn hoặc tập viết có ghi nhận. Đã thuộc là những từ
        bạn chọn “Đã nhớ”. Cần ôn là những từ chọn “Chưa nhớ” trong nhóm Đang
        học.
      </StatNote>
    </StatPanel>
  );
}
