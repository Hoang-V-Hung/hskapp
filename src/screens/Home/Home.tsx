import type { RecommendedLessonTarget } from '@/services/education/types';

import { useIsFocused, useScrollToTop } from '@react-navigation/native';
import { useRef } from 'react';
import { type ScrollView, View } from 'react-native';

import type { Paths } from '@/navigation/paths';
import type { RootTabParamList } from '@/navigation/types';

import { VocabularyStatsCard } from '@/components/molecules/VocabularyStatsCard';
import { TabScrollView } from '@/components/templates/TabScrollView';
import { PetEntry } from '@/screens/Companion/Companion';
import { usePetOverview } from '@/screens/Companion/useGarden';

import { useDashboardStats } from '@/services/analytics/useAnalytics';
import { profileName } from '@/services/auth/displayName';
import { useProfile } from '@/services/auth/useAuth';

import {
  ContinueLearningCard,
  DailyProgressCard,
  HomeLeaderboardCard,
  RecommendedLessonsCard,
  StreakCard,
} from './components';
import { useHomeLessons } from './useHomeLessons';

export type HomeContentProps = {
  readonly onNavigateToProfile: () => void;
  readonly onOpenGarden?: () => void;
  readonly onSwitchTab: (...destination: HomeDestination) => void;
};

type HomeDestination =
  | ['game', RootTabParamList[Paths.Game]?]
  | ['home' | 'profile' | 'stats']
  | ['learn', RootTabParamList[Paths.Learn]?];

export function HomeContent({
  onNavigateToProfile,
  onOpenGarden = undefined,
  onSwitchTab,
}: HomeContentProps) {
  const scroll = useRef<ScrollView>(null);
  useScrollToTop(scroll);
  const { data: profile } = useProfile();
  const dashboard = useDashboardStats();
  const focused = useIsFocused();
  const { data: garden } = usePetOverview(1, focused && !!onOpenGarden);
  const level = profile?.currentHskLevel ?? 1;
  const { nextLesson, query } = useHomeLessons(level, profile?.id);
  const openLesson = (lesson: RecommendedLessonTarget) => {
    onSwitchTab('learn', { recommendedLesson: lesson, timestamp: Date.now() });
  };
  const openSkills = () => {
    onSwitchTab('learn', {
      recommendedLesson: undefined,
      targetView: 'skills',
      timestamp: Date.now(),
    });
  };
  const openStats = () => {
    onSwitchTab('stats');
  };
  return (
    <TabScrollView maxWidth={560} paddingBottom={28} ref={scroll}>
      <DailyProgressCard
        onProfile={onNavigateToProfile}
        photoUrl={profile?.photo?.path}
        userName={profileName(profile, 'bạn')}
      />
      <View style={{ gap: 12, paddingHorizontal: 12 }}>
        <ContinueLearningCard
          onContinue={() => {
            if (nextLesson) openLesson(nextLesson);
            else openSkills();
          }}
          title={nextLesson?.title ?? `Luyện tập HSK ${level}`}
        />
        {onOpenGarden ? (
          <PetEntry data={garden} open={onOpenGarden} />
        ) : undefined}
        <VocabularyStatsCard
          missing={
            dashboard.isError
              ? 'Lỗi tải'
              : dashboard.data
                ? 'Chưa có'
                : 'Đang tải…'
          }
          onPressDetail={openStats}
          stats={dashboard.data?.vocabularyStats}
        />
        <RecommendedLessonsCard
          level={level}
          onOpenLesson={openLesson}
          onSeeAll={openSkills}
          query={query}
        />
        <StreakCard
          dashboard={dashboard}
          onRecord={openStats}
          rewardStreak={garden?.streak}
          userId={profile?.id}
        />
        <HomeLeaderboardCard
          balance={garden?.balance}
          onSeeAll={() => {
            onSwitchTab('game', {
              targetView: 'leaderboard',
              timestamp: Date.now(),
            });
          }}
          profile={profile}
        />
      </View>
    </TabScrollView>
  );
}

export default HomeContent;
