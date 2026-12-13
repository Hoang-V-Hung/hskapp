import { Text } from 'react-native';

import { ms, useTheme } from '@/theme';

import { useConnectionStatus } from '@/services/offline/useOffline';

const statusSize = 12;

export default function OfflineStatus() {
  const status = useConnectionStatus();
  const { colors } = useTheme();
  if (status === 'online') return undefined;
  return (
    <Text
      accessibilityLiveRegion="polite"
      style={{
        backgroundColor: colors.secondary,
        color: colors.dialogText,
        fontSize: ms(statusSize),
        paddingHorizontal: ms(statusSize),
        paddingVertical: ms(4),
        textAlign: 'center',
      }}
    >
      {status === 'offline'
        ? 'Bạn đang ngoại tuyến'
        : 'Chưa kết nối được máy chủ. Đang thử lại…'}
    </Text>
  );
}
