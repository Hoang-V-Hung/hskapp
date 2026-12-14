import type { DashboardStatsResponse } from '@/services/analytics/types';

import { Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

import { SectionIcon } from '@/components/molecules/SectionCard';
import { SectionNote } from '@/components/molecules/SectionNote';

import {
  formatStudySeconds,
  fromHours,
  todayStudySeconds,
} from '@/services/analytics/studyTime';

import { MetricPair, useStatsLayout } from './StatisticsUI';

type Props = {
  readonly data: DashboardStatsResponse | undefined;
  readonly dataStatus: string | undefined;
  readonly pendingCount: number;
};

export function LearningTimeCard({ data, dataStatus, pendingCount }: Props) {
  const { backgrounds, components, fonts, layout } = useTheme();
  const { compact, showBook } = useStatsLayout();
  const total = data?.timeTotalSeconds ?? fromHours(data?.timeTotal);
  const today = todayStudySeconds(data);
  const week = data?.time7DaysSeconds ?? fromHours(data?.time7Days);

  return (
    <View
      style={[components.sectionPanel, components.statisticsPanel, { gap: 10 }]}
    >
      <View
        style={[
          backgrounds.primaryAction,
          layout.row,
          layout.itemsStart,
          {
            borderRadius: 13,
            gap: 14,
            minHeight: 120,
            paddingLeft: 15,
            paddingRight: 5,
            paddingVertical: 11,
          },
          compact && { gap: 9, minHeight: 110, paddingLeft: 11 },
        ]}
      >
        <SectionIcon name="clock" />
        <View
          style={[
            layout.flex_1,
            layout.justifyCenter,
            { alignSelf: 'stretch', gap: 2 },
          ]}
        >
          <Text
            accessibilityRole="header"
            style={[
              fonts.white,
              fonts.weight_800,
              { fontSize: 18, lineHeight: 23 },
            ]}
          >
            Thời gian học
          </Text>
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[
              fonts.white,
              fonts.weight_800,
              {
                fontSize: 39,
                includeFontPadding: false,
                letterSpacing: -0.65,
                lineHeight: 46,
              },
              compact && { fontSize: 32, lineHeight: 40 },
              dataStatus && { fontSize: 21 },
            ]}
          >
            {dataStatus ?? formatStudySeconds(total)}
          </Text>
          <Text
            style={[
              fonts.white,
              fonts.weight_700,
              fonts.size_16,
              { lineHeight: 20 },
            ]}
          >
            Tổng cộng
          </Text>
        </View>
        {showBook ? (
          <View
            style={{
              alignSelf: 'flex-end',
              aspectRatio: 1.34,
              maxWidth: 125,
              width: '30%',
            }}
          >
            <OpenBook />
          </View>
        ) : undefined}
      </View>
      <View style={{ gap: 10, paddingBottom: 10, paddingHorizontal: 9 }}>
        <MetricPair
          highlight
          items={[
            {
              label: 'Hôm nay',
              value: dataStatus ?? formatStudySeconds(today),
            },
            {
              label: '7 ngày qua',
              value: dataStatus ?? formatStudySeconds(week),
            },
          ]}
        />
        <SectionNote>
          Tính thời gian ôn từ vựng, luyện kỹ năng, thi thử HSK và đấu PK. Đồng
          hồ dừng khi rời màn, app xuống nền hoặc không thao tác trong 1 phút.
          {pendingCount > 0
            ? ` Còn ${pendingCount} lượt học đang chờ đồng bộ.`
            : ''}
        </SectionNote>
      </View>
    </View>
  );
}

function OpenBook() {
  const { colors } = useTheme();
  return (
    <Svg accessible={false} height="100%" viewBox="0 0 132 99" width="100%">
      <Defs>
        <LinearGradient id="statsPaper" x1="0" x2="0.7" y1="0" y2="1">
          <Stop offset="0" stopColor={colors.studyIce} />
          <Stop offset="1" stopColor={colors.studySky} />
        </LinearGradient>
      </Defs>
      <Path
        d="M5 34Q1 35 3 41L24 93Q26 99 35 97Q55 87 73 88Q83 91 90 83Q106 74 127 72Q134 71 131 64L108 15Z"
        fill={colors.studySky}
        fillOpacity={0.58}
      />
      <Path
        d="M10 31Q7 25 13 23Q38 12 58 23Q70 5 96 3Q103 2 105 8L126 55Q128 61 123 62Q95 65 83 80Q63 74 37 84Q32 86 30 80Z"
        fill="url(#statsPaper)"
      />
      <Path
        d="M58 23Q70 5 96 3Q103 2 105 8L126 55Q128 61 123 62Q95 65 83 80Z"
        fill={colors.studyIce}
        fillOpacity={0.85}
      />
      <Path
        d="M71 26Q81 17 100 15L115 50Q98 52 87 61Z"
        fill={colors.studySky}
        fillOpacity={0.31}
      />
      <Path
        d="M27 38Q42 33 54 36M32 51Q47 46 59 49M37 64Q52 59 64 62"
        fill="none"
        opacity={0.48}
        stroke={colors.studySky}
        strokeLinecap="round"
        strokeWidth={4}
      />
      <Path
        d="M58 23L83 80"
        stroke={colors.white}
        strokeOpacity={0.5}
        strokeWidth={1.5}
      />
    </Svg>
  );
}
