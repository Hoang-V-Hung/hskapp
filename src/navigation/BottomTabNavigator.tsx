// @refresh reset
import type { TabLeaveGuard } from './tabLeaveGuard';
import type {
  BottomTabBarProps,
  BottomTabScreenProps,
} from '@react-navigation/bottom-tabs';

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TabActions } from '@react-navigation/native';
import { memo, useCallback, useRef } from 'react';

import { Paths } from '@/navigation/paths';
import type { RootTabParamList } from '@/navigation/types';
import { useTheme } from '@/theme';

import { BottomTabBar } from '@/components/organisms/BottomTabBar';
import { SafeScreen } from '@/components/templates';
import { EducationContent } from '@/screens/Education/Education';
import { GameContent } from '@/screens/Game/Game';
import { HomeContent } from '@/screens/Home/Home';
import type { HomeContentProps } from '@/screens/Home/Home';
import { ProfileContent } from '@/screens/Profile/Profile';
import { StatisticsContent } from '@/screens/Statistics/Statistics';

import { TAB_ITEMS } from './tabItems';
import { TabLeaveGuardContext } from './tabLeaveGuard';
import { usePreloadTabs } from './usePreloadTabs';

const Tab = createBottomTabNavigator<RootTabParamList>();
const renderTabBar = (props: BottomTabBarProps) => <BottomTabBar {...props} />;
const HomeScene = memo(HomeContent);
const ProfileScene = memo(ProfileContent);
const LearnScene = memo(EducationContent);
const GameScene = memo(GameContent);
const StatisticsScene = memo(StatisticsContent);

export function BottomTabNavigator() {
  const { colors } = useTheme();
  const leaveGuard = useRef<TabLeaveGuard | undefined>(undefined);
  const registerGuard = useCallback((guard: TabLeaveGuard) => {
    leaveGuard.current = guard;
    return () => {
      if (leaveGuard.current === guard) leaveGuard.current = undefined;
    };
  }, []);
  return (
    <TabLeaveGuardContext.Provider value={registerGuard}>
      <Tab.Navigator
        backBehavior="history"
        initialRouteName={Paths.Home}
        screenListeners={({ navigation, route }) => ({
          tabPress: (event) => {
            const state = navigation.getState();
            if (
              state.routes[state.index].key === route.key ||
              !leaveGuard.current
            )
              return;
            event.preventDefault();
            leaveGuard.current(() => {
              navigation.dispatch({
                ...TabActions.jumpTo(route.name),
                target: state.key,
              });
            });
          },
        })}
        screenOptions={({ route }) => ({
          headerShown: false,
          lazy: true,
          // Lesson timers and PK must still render their focus/blur cleanup.
          animation: 'none',
          freezeOnBlur: route.name !== Paths.Learn && route.name !== Paths.Game,
          sceneStyle: { backgroundColor: colors.surface },
          tabBarAccessibilityLabel: TAB_ITEMS[route.name].label,
          tabBarActiveTintColor: colors.primary,
          tabBarButtonTestID: `tab-${route.name}`,
          tabBarHideOnKeyboard: true,
          tabBarInactiveTintColor: colors.tabInactive,
          tabBarShowLabel: true,
        })}
        tabBar={renderTabBar}
      >
        <Tab.Screen component={HomeTabScreen} name={Paths.Home} />
        <Tab.Screen component={LearnScene} name={Paths.Learn} />
        <Tab.Screen component={GameScene} name={Paths.Game} />
        <Tab.Screen component={StatisticsScene} name={Paths.Statistics} />
        <Tab.Screen component={ProfileTabScreen} name={Paths.Profile} />
      </Tab.Navigator>
    </TabLeaveGuardContext.Provider>
  );
}

function HomeTabScreen({
  navigation,
}: BottomTabScreenProps<RootTabParamList, Paths.Home>) {
  const { colors } = useTheme();
  usePreloadTabs(navigation);
  const switchTab = useCallback<HomeContentProps['onSwitchTab']>(
    (...destination) => {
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
    },
    [navigation],
  );
  const openProfile = useCallback(() => {
    navigation.navigate(Paths.Profile);
  }, [navigation]);
  return (
    <SafeScreen
      edges={['top', 'left', 'right']}
      style={{ backgroundColor: colors.surface }}
    >
      <HomeScene onNavigateToProfile={openProfile} onSwitchTab={switchTab} />
    </SafeScreen>
  );
}

function ProfileTabScreen({
  navigation,
}: BottomTabScreenProps<RootTabParamList, Paths.Profile>) {
  const { colors } = useTheme();
  const logout = useCallback(
    () => navigation.getParent()?.navigate(Paths.Login),
    [navigation],
  );
  return (
    <SafeScreen
      edges={['top', 'left', 'right']}
      style={{ backgroundColor: colors.surface }}
    >
      <ProfileScene onLogout={logout} />
    </SafeScreen>
  );
}
