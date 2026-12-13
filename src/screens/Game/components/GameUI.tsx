import type { PropsWithChildren } from 'react';

import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import { UserAvatar } from '@/components/atoms/UserAvatar';

export type PlayerSummary = {
  readonly level: number;
  readonly name: string;
  readonly photoUrl?: null | string;
  readonly totalExp: number;
};

export function BackAction({ onPress }: { readonly onPress: () => void }) {
  const { colors, layout } = useTheme();
  return (
    <TouchableOpacity
      accessibilityLabel="Quay lại"
      accessibilityRole="button"
      onPress={onPress}
      style={[
        layout.itemsCenter,
        layout.justifyCenter,
        { height: 44, width: 44 },
      ]}
    >
      <StudyIcon color={colors.primary} name="back" size={24} />
    </TouchableOpacity>
  );
}

export function GameNotice({
  message,
  retry = undefined,
}: {
  readonly message: string;
  readonly retry?: () => void;
}) {
  const { fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.justifyCenter,
        layout.itemsCenter,
        { minHeight: 100, padding: 18 },
      ]}
    >
      <Text
        accessibilityLiveRegion="polite"
        style={[
          fonts.alignCenter,
          fonts.inkMuted,
          { fontSize: 14, lineHeight: 20 },
        ]}
      >
        {message}
      </Text>
      {retry ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={retry}
          style={[
            layout.justifyCenter,
            { minHeight: 44, paddingHorizontal: 14 },
          ]}
        >
          <Text style={[fonts.blueAccent, fonts.weight_700]}>Thử lại</Text>
        </TouchableOpacity>
      ) : undefined}
    </View>
  );
}

export function GameScreen({
  children = undefined,
  onActivity = undefined,
}: PropsWithChildren<{ readonly onActivity?: () => void }>) {
  const { backgrounds, layout } = useTheme();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      onTouchMove={onActivity}
      onTouchStart={onActivity}
      style={[layout.flex_1, backgrounds.white]}
    >
      <ScrollView
        contentContainerStyle={[
          layout.fullWidth,
          { alignSelf: 'center', maxWidth: 540, paddingBottom: 22 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function GameTitle({
  duel = false,
  onBack,
  title,
}: {
  readonly duel?: boolean;
  readonly onBack: () => void;
  readonly title: string;
}) {
  const { backgrounds, fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        {
          gap: 7,
          minHeight: 62,
          paddingLeft: 4,
          paddingRight: 14,
          paddingVertical: 8,
        },
      ]}
    >
      <BackAction onPress={onBack} />
      <Text
        accessibilityRole="header"
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        numberOfLines={2}
        style={[
          fonts.inkNavy,
          fonts.weight_900,
          layout.flex_1,
          { fontSize: 23, letterSpacing: -0.55, lineHeight: 29 },
        ]}
      >
        {title}
      </Text>
      {duel ? (
        <View
          style={[
            backgrounds.blueTint,
            { borderRadius: 24, paddingHorizontal: 16, paddingVertical: 7 },
          ]}
        >
          <Text style={[fonts.blueAccent, fonts.weight_800, fonts.size_16]}>
            1 vs 1
          </Text>
        </View>
      ) : undefined}
    </View>
  );
}

export function OpponentAvatar({
  name,
  photoUrl = undefined,
  size,
}: {
  readonly name: string;
  readonly photoUrl?: null | string;
  readonly size: number;
}) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return photoUrl ? (
    <UserAvatar photoUrl={photoUrl} size={size} />
  ) : (
    <View
      style={[
        layout.itemsCenter,
        layout.justifyCenter,
        backgrounds.duelSky,
        {
          borderColor: colors.blueBorder,
          borderRadius: size / 2,
          borderWidth: 1,
          height: size,
          width: size,
        },
      ]}
    >
      <Text style={[fonts.blueAccent, fonts.weight_900, { fontSize: 21 }]}>
        {name.trim().charAt(0).toUpperCase() || '?'}
      </Text>
    </View>
  );
}

export function PlayerCard({ player }: { readonly player: PlayerSummary }) {
  const { backgrounds, fonts, layout } = useTheme();
  return (
    <View
      style={[
        backgrounds.blueTint,
        layout.row,
        layout.itemsCenter,
        {
          borderRadius: 16,
          gap: 12,
          minHeight: 60,
          paddingLeft: 16,
          paddingRight: 10,
          paddingVertical: 8,
        },
      ]}
    >
      <UserAvatar photoUrl={player.photoUrl} size={44} />
      <View style={[layout.flex_1, { gap: 2 }]}>
        <View style={[layout.row, layout.itemsCenter, { gap: 4 }]}>
          <Text
            numberOfLines={1}
            style={[
              fonts.inkNavy,
              fonts.weight_800,
              { flexShrink: 1, fontSize: 17 },
            ]}
          >
            {player.name}
          </Text>
          <Text style={[fonts.streakRed, fonts.weight_800, { fontSize: 16 }]}>
            (Bạn)
          </Text>
        </View>
        <Text style={[fonts.inkNavy, { fontSize: 13 }]}>
          Level {player.level}
        </Text>
      </View>
      <View
        style={[
          backgrounds.duelSky,
          {
            borderRadius: 20,
            maxWidth: '40%',
            paddingHorizontal: 10,
            paddingVertical: 6,
          },
        ]}
      >
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[fonts.inkNavy, fonts.weight_800, { fontSize: 15 }]}
        >
          {player.totalExp.toLocaleString('vi-VN')} EXP
        </Text>
      </View>
    </View>
  );
}
