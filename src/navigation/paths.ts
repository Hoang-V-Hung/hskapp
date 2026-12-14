import {
  getUser,
  hasCompletedSurvey,
  isAuthenticated,
} from '@/services/storage';

export const enum Paths {
  Companion = 'companion',
  Example = 'example',
  Login = 'login',
  Register = 'register',
  Home = 'home',
  Statistics = 'statistics',
  Profile = 'profile',
  Learn = 'learn',
  Game = 'game',
  MainTabs = 'mainTabs',
  Survey = 'survey',
  ForgotPassword = 'forgotPassword',
  ResetPassword = 'resetPassword',
}

export function getSignedInRoute(userId: number | string) {
  return hasCompletedSurvey(userId) ? Paths.MainTabs : Paths.Survey;
}

export function getInitialRoute() {
  if (!isAuthenticated()) return Paths.Login;
  const user = getUser<{ id: number | string }>();
  return user?.id == undefined ? Paths.Login : getSignedInRoute(user.id);
}
