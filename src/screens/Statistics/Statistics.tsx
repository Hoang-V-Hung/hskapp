import { useEffect, useSyncExternalStore } from 'react';

import { useTheme } from '@/theme';

import { AccountSections } from '@/components/molecules/IllustratedTabHeader';
import { VocabularyStatsCard } from '@/components/molecules/VocabularyStatsCard';
import { SafeScreen } from '@/components/templates';
import { TabScrollView } from '@/components/templates/TabScrollView';

import {
  getPendingStudyCount,
  subscribeStudyEvents,
} from '@/services/analytics/recording';
import { useDashboardStats } from '@/services/analytics/useAnalytics';
import { AppAlert } from '@/services/feedback/appAlert';

import { ActivityTimeCard } from './components/ActivityTimeCard';
import { LearningTimeCard } from './components/LearningTimeCard';
import { useStatsLayout } from './components/StatisticsUI';
import { WeeklyChartCard } from './components/WeeklyChartCard';

export function StatisticsContent() {
  const { backgrounds } = useTheme();
  const { compact, stacked } = useStatsLayout();
  const { data, isError } = useDashboardStats();
  const pendingCount = useSyncExternalStore(
    subscribeStudyEvents,
    getPendingStudyCount,
    getPendingStudyCount,
  );
  const dataStatus = isError
    ? 'Không tải được'
    : data
      ? undefined
      : 'Đang tải…';
  useEffect(() => {
    if (isError)
      AppAlert.error(
        'Chưa tải được thống kê',
        'Vui lòng kiểm tra kết nối và thử lại.',
      );
  }, [isError]);

  return (
    <SafeScreen edges={['top', 'left', 'right']} style={backgrounds.white}>
      <TabScrollView paddingBottom={26}>
        <AccountSections compact={compact} page="statistics">
          <LearningTimeCard
            data={data}
            dataStatus={dataStatus}
            pendingCount={pendingCount}
          />
          <WeeklyChartCard data={data} dataStatus={dataStatus} />
          <ActivityTimeCard
            activityTimes={data?.activityTimes}
            dataStatus={dataStatus}
          />
          <VocabularyStatsCard
            compact={compact}
            detailed
            missing={dataStatus ?? 'Chưa có'}
            stacked={stacked}
            stats={dataStatus ? undefined : data?.vocabularyStats}
          />
        </AccountSections>
      </TabScrollView>
    </SafeScreen>
  );
}
export default StatisticsContent;
