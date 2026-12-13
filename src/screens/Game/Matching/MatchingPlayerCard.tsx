import { ActivityIndicator, Text, View } from 'react-native';

import { useStudyLayout } from '@/hooks/useStudyLayout';
import { useTheme } from '@/theme';

import { UserAvatar } from '@/components/atoms/UserAvatar';

import { PanelTint } from '../components/GameArt';

type MatchingPlayerCardProps = {
  readonly busy?: boolean;
  readonly photoUrl?: null | string;
  readonly placeholder?: boolean;
  readonly statusText: string;
  readonly tone?: 'error' | 'matched' | 'pending';
  readonly userName: string;
};

const portraitSize = { compact: 68, regular: 84 };

export function MatchingPlayerCard({
  busy = false,
  photoUrl = undefined,
  placeholder = false,
  statusText,
  tone = 'pending',
  userName,
}: MatchingPlayerCardProps) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const { compact } = useStudyLayout();
  const size = compact ? portraitSize.compact : portraitSize.regular;
  const color =
    tone === 'matched'
      ? colors.success
      : tone === 'error'
        ? colors.red500
        : colors.primaryAction;
  const statusBackground =
    tone === 'matched'
      ? backgrounds.greenTint
      : tone === 'error'
        ? backgrounds.redTint
        : backgrounds.duelSky;
  return (
    <View
      style={[
        layout.flex_1,
        layout.itemsCenter,
        layout.justifyCenter,
        backgrounds.white,
        {
          alignSelf: 'stretch',
          borderColor: colors.blueBorder,
          borderRadius: 16,
          borderWidth: 1,
          gap: 7,
          minHeight: 184,
          overflow: 'hidden',
          paddingHorizontal: 8,
          paddingVertical: 15,
        },
        compact && {
          minHeight: 160,
          paddingHorizontal: 5,
          paddingVertical: 11,
        },
      ]}
    >
      <PanelTint />
      {placeholder ? (
        <View
          style={[
            layout.itemsCenter,
            layout.justifyCenter,
            backgrounds.blueTint,
            { borderRadius: size / 2, height: size, width: size },
          ]}
        >
          <Text
            style={[
              fonts.primary,
              fonts.weight_900,
              { fontSize: 44, includeFontPadding: false },
            ]}
          >
            ?
          </Text>
        </View>
      ) : (
        <UserAvatar photoUrl={photoUrl} size={size} />
      )}
      <Text
        accessibilityLabel={userName}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        numberOfLines={1}
        style={[
          fonts.inkNavy,
          fonts.weight_800,
          fonts.alignCenter,
          layout.fullWidth,
          { fontSize: 18, lineHeight: 23 },
        ]}
      >
        {userName}
      </Text>
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          layout.justifyCenter,
          statusBackground,
          {
            borderRadius: 20,
            gap: 4,
            maxWidth: '100%',
            minHeight: 30,
            paddingHorizontal: 8,
            paddingVertical: 5,
          },
          compact && { gap: 2, paddingHorizontal: 4 },
        ]}
      >
        {busy ? (
          <ActivityIndicator
            color={colors.primary}
            size="small"
            style={{ height: 16, transform: [{ scale: 0.72 }], width: 16 }}
          />
        ) : undefined}
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.84}
          numberOfLines={2}
          style={[
            fonts.weight_700,
            fonts.alignCenter,
            fonts.size_12,
            compact && { fontSize: 11 },
            { color, flexShrink: 1, lineHeight: 16 },
          ]}
        >
          {statusText}
        </Text>
      </View>
    </View>
  );
}

export default MatchingPlayerCard;
