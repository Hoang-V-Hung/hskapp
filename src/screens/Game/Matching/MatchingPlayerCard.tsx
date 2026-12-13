import { ActivityIndicator, Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { UserAvatar } from '@/components/atoms';

type MatchingPlayerCardProps = {
  readonly busy?: boolean;
  readonly photoUrl?: null | string;
  readonly placeholder?: boolean;
  readonly statusText?: string;
  readonly tone?: 'error' | 'matched' | 'pending';
  readonly userName: string;
};

export function MatchingPlayerCard({
  busy = undefined,
  photoUrl = undefined,
  placeholder = undefined,
  statusText = 'Đang kết nối',
  tone = 'pending',
  userName,
}: MatchingPlayerCardProps) {
  const { colors } = useTheme();
  const color =
    tone === 'matched'
      ? colors.success
      : tone === 'error'
        ? colors.red500
        : colors.primaryAction;
  const statusBackground =
    tone === 'matched'
      ? colors.greenTint
      : tone === 'error'
        ? colors.redTint
        : colors.accentLightBlue;
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: colors.white,
        borderColor: colors.panelBorder,
        borderRadius: 16,
        borderWidth: 1,
        flex: 1,
        justifyContent: 'center',
        minHeight: 164,
        minWidth: 0,
        paddingHorizontal: 10,
        paddingVertical: 16,
      }}
    >
      {placeholder ? (
        <View
          style={{
            alignItems: 'center',
            backgroundColor: colors.accentLightBlue,
            borderRadius: 28,
            height: 56,
            justifyContent: 'center',
            marginBottom: 12,
            width: 56,
          }}
        >
          <Text
            style={{
              color: colors.primary,
              fontSize: 24,
              fontWeight: '700',
            }}
          >
            ?
          </Text>
        </View>
      ) : (
        <UserAvatar
          photoUrl={photoUrl}
          size={56}
          style={{ marginBottom: 12 }}
        />
      )}
      <View
        style={{
          alignSelf: 'stretch',
          justifyContent: 'center',
          marginBottom: 10,
          minHeight: 38,
        }}
      >
        <Text
          numberOfLines={2}
          style={{
            color: colors.inkNavy,
            fontSize: 14,
            fontWeight: '700',
            lineHeight: 19,
            textAlign: 'center',
          }}
        >
          {userName}
        </Text>
      </View>
      <View
        style={{
          alignItems: 'center',
          backgroundColor: statusBackground,
          borderRadius: 999,
          flexDirection: 'row',
          gap: 4,
          justifyContent: 'center',
          maxWidth: '100%',
          minHeight: 28,
          paddingHorizontal: 8,
          paddingVertical: 5,
        }}
      >
        {busy ? (
          <ActivityIndicator
            color={color}
            size="small"
            style={{ transform: [{ scale: 0.7 }] }}
          />
        ) : undefined}
        <Text
          style={{
            color,
            flexShrink: 1,
            fontSize: 12,
            fontWeight: '600',
            lineHeight: 16,
            textAlign: 'center',
          }}
        >
          {statusText}
        </Text>
      </View>
    </View>
  );
}

export default MatchingPlayerCard;
