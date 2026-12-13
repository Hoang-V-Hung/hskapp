import { useEffect, useSyncExternalStore } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { useTheme } from '@/theme';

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
        <View
          style={[
            layout.fullWidth,
            {
              gap: 12,
              maxWidth: 560,
              paddingHorizontal: 16,
              paddingTop: 12,
            },
            compact && { paddingHorizontal: 12 },
          ]}
        >
          <View style={{ gap: 5, marginBottom: 3, paddingHorizontal: 4 }}>
            <Text
              accessibilityRole="header"
              style={[
                fonts.inkNavy,
                fonts.weight_800,
                {
                  fontSize: 27,
                  letterSpacing: -0.6,
                  lineHeight: 34,
                },
                compact && fonts.size_24,
              ]}
            >
              Thống kê học tập
            </Text>
            <Text
              style={[
                fonts.inkMuted,
                { fontSize: 14, lineHeight: 20 },
                compact && fonts.size_12,
              ]}
            >
              Toàn bộ hành trình học của bạn, tính đến hôm nay.
            </Text>
          </View>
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
