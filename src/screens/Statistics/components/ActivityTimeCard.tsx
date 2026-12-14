import type { DashboardStatsResponse } from '@/services/analytics/types';

import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import SectionCard from '@/components/molecules/SectionCard';
import { vocabularyReviewIcon } from '@/components/molecules/VocabularyStatsCard';

import { formatStudySeconds } from '@/services/analytics/studyTime';

type Props = {
  readonly activityTimes: DashboardStatsResponse['activityTimes'];
  readonly dataStatus: string | undefined;
};

const full = 100;
const activities = [
  {
    color: 'primary',
    icon: vocabularyReviewIcon,
    key: 'review',
    label: 'Ôn từ vựng',
  },
  {
    color: 'activityGreen',
    icon: 'exercise',
    key: 'practice',
    label: 'Luyện kỹ năng',
  },
  {
    color: 'activityPurple',
    icon: 'mockExam',
    key: 'exam',
    label: 'Thi thử HSK',
  },
  { color: 'amber', icon: 'duel', key: 'pk', label: 'Đấu PK' },
] as const;

export function ActivityTimeCard({ activityTimes, dataStatus }: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const total = activities.reduce(
    (sum, { key }) => sum + (activityTimes?.[key] ?? 0),
    0,
  );
  const missing = dataStatus ?? (activityTimes ? undefined : 'Chưa có dữ liệu');

  return (
    <SectionCard icon="activity" title="Thời gian theo hoạt động">
      <View style={{ gap: 15, paddingBottom: 8, paddingHorizontal: 2 }}>
        {activities.map(({ color, icon, key, label }) => {
          const seconds = activityTimes?.[key] ?? 0;
          const percent = total > 0 ? (seconds / total) * full : 0;
          const detail =
            missing ??
            `${formatStudySeconds(seconds)} · ${Math.round(percent)}%`;
          return (
            <View
              accessibilityLabel={`${label}, ${detail}`}
              accessible
              key={key}
              style={[layout.row, layout.itemsCenter, { gap: 13 }]}
            >
              <StudyIcon color={colors.heroBlue} name={icon} size={24} />
              <View style={[layout.flex_1, { gap: 6 }]}>
                <View
                  style={[
                    layout.row,
                    layout.wrap,
                    layout.itemsCenter,
                    layout.justifyBetween,
                    { columnGap: 6, rowGap: 2 },
                  ]}
                >
                  <Text
                    style={[
                      fonts.inkNavy,
                      fonts.weight_700,
                      { fontSize: 15, lineHeight: 20 },
                    ]}
                  >
                    {label}
                  </Text>
                  <Text
                    style={[fonts.inkMuted, { fontSize: 13, lineHeight: 18 }]}
                  >
                    {detail}
                  </Text>
                </View>
                <View
                  style={[
                    backgrounds.primaryLight,
                    { borderRadius: 5, height: 8, overflow: 'hidden' },
                  ]}
                >
                  <View
                    style={{
                      backgroundColor: colors[color],
                      borderRadius: 4,
                      height: '100%',
                      minWidth: seconds > 0 ? 4 : 0,
                      width: `${percent}%`,
                    }}
                  />
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </SectionCard>
  );
}
