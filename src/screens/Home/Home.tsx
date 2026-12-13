import type { RecommendedLessonTarget } from '@/services/education/types';

import { useScrollToTop } from '@react-navigation/native';
import { useRef } from 'react';
import { ScrollView, View } from 'react-native';

import { Paths } from '@/navigation/paths';
import type { RootScreenProps, RootTabParamList } from '@/navigation/types';
import { useTheme } from '@/theme';

import { SafeScreen } from '@/components/templates';

import { useProfile } from '@/services/auth/useAuth';

import {
  ContinueLearningCard,
  DailyProgressCard,
  HomeLeaderboardCard,
  RecommendedLessonsCard,
  StreakCard,
  VocabularyStatsCard,
} from './components';
import { useHomeLessons } from './useHomeLessons';

export type HomeContentProps = {
  readonly onNavigateToProfile: () => void;
  readonly onSwitchTab: (...destination: HomeDestination) => void;
};

type HomeDestination =
  | ['game', RootTabParamList[Paths.Game]?]
  | ['home' | 'profile' | 'stats']
  | ['learn', RootTabParamList[Paths.Learn]?];

export function Home({ navigation }: RootScreenProps<Paths.Home>) {
  const { backgrounds } = useTheme();
  return (
    <SafeScreen style={backgrounds.white}>
      <HomeContent
        onNavigateToProfile={() => {
          navigation.navigate(Paths.Profile);
        }}
        onSwitchTab={(...destination) => {
          const [tab, parameters] = destination;
          switch (tab) {
            case 'game': {
              navigation.navigate(Paths.Game, parameters);
              break;
            }
            case 'learn': {
              navigation.navigate(Paths.Learn, parameters);
              break;
            }
            case 'profile': {
              navigation.navigate(Paths.Profile);
              break;
            }
            case 'stats': {
              navigation.navigate(Paths.Statistics);
              break;
            }
            default: {
              navigation.navigate(Paths.Home);
            }
          }
        }}
      />
    </SafeScreen>
  );
}

export function HomeContent({
  onNavigateToProfile,
  onSwitchTab,
}: HomeContentProps) {
  const scroll = useRef<ScrollView>(null);
  useScrollToTop(scroll);
  const { data: profile } = useProfile();
  const { backgrounds, layout } = useTheme();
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
    <ScrollView
      contentContainerStyle={[layout.itemsCenter, { paddingBottom: 28 }]}
      ref={scroll}
      showsVerticalScrollIndicator={false}
      style={backgrounds.white}
    >
      <View style={[layout.fullWidth, { maxWidth: 560 }]}>
        <DailyProgressCard
          onProfile={onNavigateToProfile}
          photoUrl={profile?.photo?.path}
          userName={
            [profile?.fullName?.trim(), profile?.username?.trim()].find(
              Boolean,
            ) ?? 'bạn'
          }
        />
        <View style={{ gap: 12, paddingHorizontal: 12 }}>
          <ContinueLearningCard
            onContinue={() => {
              if (nextLesson) openLesson(nextLesson);
              else openSkills();
            }}
            title={nextLesson?.title ?? `Luyện tập HSK ${level}`}
          />
          <VocabularyStatsCard onPressDetail={openStats} />
          <RecommendedLessonsCard
            level={level}
            onOpenLesson={openLesson}
            onSeeAll={openSkills}
            query={query}
          />
          <StreakCard onRecord={openStats} />
          <HomeLeaderboardCard
            onSeeAll={() => {
              onSwitchTab('game', {
                targetView: 'leaderboard',
                timestamp: Date.now(),
              });
            }}
          />
        </View>
      </View>
    </ScrollView>
  );
}

export default Home;
