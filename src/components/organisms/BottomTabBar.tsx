import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

import { TabActions } from '@react-navigation/native';
import { memo, useCallback, useEffect, useState } from 'react';
import { Animated, Keyboard, Platform, Pressable, Text } from 'react-native';

import { TAB_ITEMS } from '@/navigation/tabItems';
import { useTheme } from '@/theme';

import IconByVariant from '@/components/atoms/IconByVariant/IconByVariant';
import { StudyIcon } from '@/components/atoms/StudyIcon';
import OfflineStatus from '@/components/molecules/OfflineStatus';

const tabHeight = 56;
const TabIcon = memo(IconByVariant);
const TabButton = memo(function TabButton({
  color,
  icon,
  label,
  learning,
  onLongPress,
  onSelect,
  rippleColor,
  routeKey,
  selected,
  testID,
}: {
  readonly color: string;
  readonly icon: (typeof TAB_ITEMS)[keyof typeof TAB_ITEMS]['icon'];
  readonly label: string;
  readonly learning: boolean;
  readonly onLongPress: (key: string) => void;
  readonly onSelect: (key: string) => void;
  readonly rippleColor: string;
  readonly routeKey: string;
  readonly selected: boolean;
  readonly testID: string | undefined;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      android_ripple={{ borderless: false, color: rippleColor }}
      onLongPress={() => {
        onLongPress(routeKey);
      }}
      onPress={() => {
        onSelect(routeKey);
      }}
      style={{
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        minHeight: 44,
        overflow: 'hidden',
      }}
      testID={testID}
    >
      {learning && icon !== 'learn' ? (
        <StudyIcon color={color} name={icon} size={22} />
      ) : (
        <TabIcon color={color} path={icon} />
      )}
      <Text
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        numberOfLines={1}
        style={{
          color: selected && !learning ? colors.blueAccent : color,
          fontSize: 12,
          fontWeight: selected ? '700' : '500',
          includeFontPadding: false,
          lineHeight: 16,
          marginTop: 2,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
});

export const BottomTabBar = memo(function BottomTabBar({
  descriptors,
  insets,
  navigation,
  state,
}: BottomTabBarProps) {
  const { colors } = useTheme();
  const [keyboardVisible, setKeyboardVisible] = useState(() =>
    Keyboard.isVisible(),
  );
  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setKeyboardVisible(true);
      },
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
      },
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const select = useCallback(
    (key: string) => {
      const event = navigation.emit({
        canPreventDefault: true,
        target: key,
        type: 'tabPress',
      });
      const current = navigation.getState();
      const route = current.routes.find((item) => item.key === key);
      if (
        !route ||
        event.defaultPrevented ||
        current.routes[current.index].key === key
      )
        return;
      navigation.dispatch({
        ...TabActions.jumpTo(route.name, route.params),
        target: current.key,
      });
    },
    [navigation],
  );
  const longPress = useCallback(
    (key: string) => {
      navigation.emit({ target: key, type: 'tabLongPress' });
    },
    [navigation],
  );
  const learning =
    TAB_ITEMS[state.routes[state.index].name as keyof typeof TAB_ITEMS].icon ===
    'learn';
  const options = descriptors[state.routes[state.index].key].options;
  if (keyboardVisible && options.tabBarHideOnKeyboard) return undefined;
  return (
    <>
      <OfflineStatus />
      <Animated.View
        role="tablist"
        style={[
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.gray100,
            borderTopWidth: 1,
            flexDirection: 'row',
            minHeight: tabHeight + insets.bottom,
            paddingBottom: 4 + insets.bottom,
            paddingTop: 4,
          },
          options.tabBarStyle,
        ]}
      >
        {state.routes.map((route, index) => {
          const tab = TAB_ITEMS[route.name as keyof typeof TAB_ITEMS];
          const descriptor = descriptors[route.key].options;
          return (
            <TabButton
              color={
                learning
                  ? index === state.index
                    ? colors.studyBlue
                    : colors.inkMuted
                  : index === state.index
                    ? (descriptor.tabBarActiveTintColor ?? colors.primary)
                    : (descriptor.tabBarInactiveTintColor ?? colors.tabInactive)
              }
              icon={tab.icon}
              key={route.key}
              label={descriptor.tabBarAccessibilityLabel ?? tab.label}
              learning={learning}
              onLongPress={longPress}
              onSelect={select}
              rippleColor={colors.gray100}
              routeKey={route.key}
              selected={index === state.index}
              testID={descriptor.tabBarButtonTestID}
            />
          );
        })}
      </Animated.View>
    </>
  );
});
