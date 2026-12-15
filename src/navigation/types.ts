import type { RecommendedLessonTarget } from '@/services/education/types';
import type { NavigatorScreenParams } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';

import type { Paths } from '@/navigation/paths';

export type LearnScreenParameters = {
  recommendedLesson?: RecommendedLessonTarget;
  targetView?: 'skills';
  timestamp?: number;
};

export type RootScreenProps<
  S extends keyof RootStackParamList = keyof RootStackParamList,
> = StackScreenProps<RootStackParamList, S>;

export type RootStackParamList = {
  [Paths.Companion]: { page: 'eggs' | 'feed' } | undefined;
  [Paths.Example]: undefined;
  [Paths.ForgotPassword]: undefined;
  [Paths.Login]: undefined;
  [Paths.MainTabs]: NavigatorScreenParams<RootTabParamList> | undefined;
  [Paths.Register]: undefined;
  [Paths.ResetPassword]: { email?: string; hash?: string } | undefined;
  [Paths.Survey]: undefined;
};

export type RootTabParamList = {
  [Paths.Game]:
    | {
        targetView?: 'battle' | 'leaderboard' | 'main' | 'matching' | 'rules';
        timestamp?: number;
      }
    | undefined;
  [Paths.Home]: undefined;
  [Paths.Learn]: LearnScreenParameters | undefined;
  [Paths.Profile]: undefined;
  [Paths.Statistics]: undefined;
};
