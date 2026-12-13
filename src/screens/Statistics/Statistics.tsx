import { useEffect, useSyncExternalStore } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { AccountHeader } from '@/components/molecules/IllustratedTabHeader';
import { SafeScreen } from '@/components/templates';

import {
  getPendingStudyCount,
  subscribeStudyEvents,
} from '@/services/analytics/recording';
import { useDashboardStats } from '@/services/analytics/useAnalytics';
import { AppAlert } from '@/services/feedback/appAlert';

import { ActivityTimeCard } from './components/ActivityTimeCard';
import { LearningTimeCard } from './components/LearningTimeCard';
import { useStatsLayout } from './components/StatisticsUI';
import { VocabularyCard } from './components/VocabularyCard';
import { WeeklyChartCard } from './components/WeeklyChartCard';

export function StatisticsContent() {
  const { backgrounds, fonts, layout } = useTheme();
  const { compact } = useStatsLayout();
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
      <ScrollView
        contentContainerStyle={[layout.itemsCenter, { paddingBottom: 26 }]}
        showsVerticalScrollIndicator={false}
      >
        <AccountHeader page="statistics" />
        <View
          style={[
            layout.fullWidth,
            { gap: 12, maxWidth: 540, paddingHorizontal: 16 },
            compact && { paddingHorizontal: 12 },
          ]}
        >
          <Text
            style={[
              fonts.inkMuted,
              { fontSize: 14, lineHeight: 20, paddingHorizontal: 4 },
              compact && fonts.size_12,
            ]}
          >
            Toàn bộ hành trình học của bạn, tính đến hôm nay.
          </Text>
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
          <VocabularyCard
            dataStatus={dataStatus}
            stats={data?.vocabularyStats}
          />
        </View>
      </ScrollView>
    </SafeScreen>
  );
}
export default StatisticsContent;
