import type { PkRecord } from '@/services/leaderboard';
import type { PropsWithChildren, ReactNode } from 'react';

import { Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { PkRecordText } from '@/components/atoms/PkRecordText';
import { StudyIcon } from '@/components/atoms/StudyIcon';
import { UserAvatar } from '@/components/atoms/UserAvatar';
import { TabScrollView } from '@/components/templates/TabScrollView';

import { formatLT } from '@/services/companions';
import { pkWinRate } from '@/services/leaderboard';

import { GameHeaderArt, type HeaderIllustration } from './GameHeaderArt';

export type PlayerSummary = {
  readonly level: number;
  readonly name: string;
  readonly photoUrl?: null | string;
  readonly pkRecord?: PkRecord;
  readonly rank?: null | number;
  readonly spiritStones?: null | number;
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

const bottomInset = { regular: 22, withFooter: 8 };
const screenWidth = 540;
export function GameScreen({
  children = undefined,
  footer = undefined,
  header = undefined,
  onActivity = undefined,
  scrollKey = undefined,
}: PropsWithChildren<{
  readonly footer?: ReactNode;
  readonly header?: ReactNode;
  readonly onActivity?: () => void;
  readonly scrollKey?: string;
}>) {
  const { backgrounds, layout } = useTheme();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      onTouchMove={onActivity}
      onTouchStart={onActivity}
      style={[layout.flex_1, backgrounds.white]}
    >
      {header ? (
        <View
          style={[
            layout.fullWidth,
            { alignSelf: 'center', maxWidth: screenWidth },
          ]}
        >
          {header}
        </View>
      ) : undefined}
      <TabScrollView
        key={scrollKey}
        maxWidth={screenWidth}
        paddingBottom={footer ? bottomInset.withFooter : bottomInset.regular}
      >
        {children}
      </TabScrollView>
      {footer ? (
        <View
          style={[
            layout.fullWidth,
            { alignSelf: 'center', maxWidth: screenWidth, padding: 10 },
          ]}
        >
          {footer}
        </View>
      ) : undefined}
    </SafeAreaView>
  );
}

export function GameTitle({
  duel = false,
  illustration = undefined,
  onBack,
  title,
}: {
  readonly duel?: boolean;
  readonly illustration?: HeaderIllustration;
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
        illustration && { paddingBottom: 12, paddingTop: 6, zIndex: 1 },
      ]}
    >
      <BackAction onPress={onBack} />
      <Text
        accessibilityRole="header"
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        numberOfLines={illustration ? 1 : 2}
        style={[
          fonts.inkNavy,
          fonts.weight_900,
          layout.flex_1,
          { fontSize: 23, letterSpacing: -0.55, lineHeight: 29 },
          illustration && { fontSize: 21, includeFontPadding: false },
        ]}
      >
        {title}
      </Text>
      {illustration ? (
        <View
          pointerEvents="none"
          style={
            illustration === 'rules'
              ? { height: 44, maxWidth: 102, width: '28%' }
              : { height: 44, maxWidth: 132, width: '36%' }
          }
        >
          <View
            style={[
              layout.absolute,
              layout.fullWidth,
              illustration === 'rules'
                ? { height: 68, top: -6 }
                : { height: 73, top: -4 },
            ]}
          >
            <GameHeaderArt name={illustration} />
          </View>
        </View>
      ) : undefined}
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
  const { level, name, photoUrl, pkRecord, rank, spiritStones } = player;
  const rankLabel = rank ? `Hạng ${rank} · ` : '';
  const detail = pkRecord
    ? `${rankLabel}${pkRecord.totalMatches.toLocaleString('vi-VN')} trận`
    : rank === null
      ? 'Chưa xếp hạng'
      : `${rankLabel}Level ${level}`;
  const score = pkRecord
    ? pkRecord.totalMatches
      ? `${pkWinRate(pkRecord)} thắng`
      : '—'
    : spiritStones == undefined
      ? '— LT'
      : formatLT(spiritStones);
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
      <UserAvatar photoUrl={photoUrl} size={44} />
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
            {name}
          </Text>
          <Text style={[fonts.streakRed, fonts.weight_800, { fontSize: 16 }]}>
            (Bạn)
          </Text>
        </View>
        <Text style={[fonts.inkNavy, { fontSize: 13 }]}>{detail}</Text>
        {pkRecord && pkRecord.totalMatches > 0 ? (
          <PkRecordText record={pkRecord} />
        ) : undefined}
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
          {score}
        </Text>
      </View>
    </View>
  );
}
