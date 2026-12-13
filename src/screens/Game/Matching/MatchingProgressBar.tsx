import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { useTheme } from '@/theme';

const secondMs = 1000;
const minute = 60;
export function MatchingProgressBar({
  active = true,
  isMatched = false,
  readyCount = 0,
}: {
  readonly active?: boolean;
  readonly isMatched?: boolean;
  readonly readyCount?: number;
}) {
  const { colors } = useTheme();
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!active || isMatched) return;
    const start = Date.now();
    const timer = setInterval(() => {
      setSeconds(Math.floor((Date.now() - start) / secondMs));
    }, secondMs);
    return () => {
      clearInterval(timer);
    };
  }, [active, isMatched]);
  return (
    <View
      style={{
        alignItems: 'center',
        backgroundColor: isMatched ? colors.greenTint : colors.blueTint,
        borderRadius: 999,
        flexDirection: 'row',
        gap: 8,
        justifyContent: 'center',
        marginBottom: 24,
        minHeight: 44,
        paddingHorizontal: 16,
        paddingVertical: 10,
        width: '100%',
      }}
    >
      {active && !isMatched ? (
        <ActivityIndicator color={colors.primaryAction} size="small" />
      ) : undefined}
      <Text
        accessibilityLiveRegion={isMatched ? 'polite' : 'none'}
        style={{
          color: isMatched ? colors.success : colors.inkNavy,
          flexShrink: 1,
          fontSize: 14,
          fontVariant: ['tabular-nums'],
          fontWeight: '600',
          textAlign: 'center',
        }}
      >
        {isMatched
          ? String(readyCount) + '/2 người đã sẵn sàng'
          : active
            ? 'Đã chờ ' +
              String(Math.floor(seconds / minute)) +
              ':' +
              String(seconds % minute).padStart(2, '0')
            : 'Đã dừng tìm trận'}
      </Text>
    </View>
  );
}

export default MatchingProgressBar;
