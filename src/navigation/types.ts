import type { RecommendedLessonTarget } from '@/services/education/types';
import type { StackScreenProps } from '@react-navigation/stack';

import type { Paths } from '@/navigation/paths';

export interface LearnScreenParams {
  recommendedLesson?: RecommendedLessonTarget;
  targetView?: 'skills';
  timestamp?: number;
}

export type RootScreenProps<
  S extends keyof RootStackParamList = keyof RootStackParamList,
> = StackScreenProps<RootStackParamList, S>;

export type RootStackParamList = {
  [Paths.Example]: undefined;
  [Paths.ForgotPassword]: undefined;
  [Paths.Login]: undefined;
  [Paths.MainTabs]: undefined;
  [Paths.Onboarding]: undefined;
  [Paths.Register]: undefined;
  [Paths.ResetPassword]: { email?: string; hash?: string } | undefined;
  [Paths.Startup]: undefined;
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
  [Paths.Learn]: LearnScreenParams | undefined;
  [Paths.Profile]: undefined;
  [Paths.Statistics]: undefined;
};
