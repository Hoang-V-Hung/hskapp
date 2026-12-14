import type { ReactNode } from 'react';

import { ActivityIndicator, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ms, useTheme, vs } from '@/theme';

const statusLayout = {
  buttonPadding: 12,
  buttonRadius: 8,
  gap: 16,
  listeningGap: 14,
};

type Props = {
  readonly children: ReactNode;
  readonly markActivity?: () => void;
  readonly status?: 'exam' | 'listening' | 'practice';
};

type StatusProps = {
  readonly emptyMessage?: string;
  readonly loading: boolean;
  readonly onBack: () => void;
  readonly variant?: Props['status'];
};

export function PracticeScreen({
  children,
  markActivity = undefined,
  status = undefined,
}: Props) {
  const { backgrounds, layout } = useTheme();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      onTouchMove={markActivity}
      onTouchStart={markActivity}
      style={[
        layout.flex_1,
        status === 'listening' ? backgrounds.primaryLight : backgrounds.white,
        status && [
          layout.itemsCenter,
          layout.justifyCenter,
          {
            gap:
              status === 'listening'
                ? statusLayout.listeningGap
                : vs(statusLayout.gap),
          },
        ],
      ]}
    >
      {children}
    </SafeAreaView>
  );
}

export function PracticeStatus({
  emptyMessage = 'Không có câu hỏi nào.',
  loading,
  onBack,
  variant = 'practice',
}: StatusProps) {
  const { backgrounds, colors, fonts } = useTheme();
  const listening = variant === 'listening';
  return (
    <PracticeScreen status={variant}>
      {loading && variant !== 'practice' ? (
        <ActivityIndicator
          accessibilityLabel={
            listening ? 'Đang tải bài luyện nghe' : 'Đang tải đề thi'
          }
          color={listening ? colors.primary : colors.primaryAction}
          size="large"
        />
      ) : (
        <Text style={[fonts.inkMuted, fonts.size_16]}>
          {loading ? 'Đang tải dữ liệu...' : emptyMessage}
        </Text>
      )}
      {!loading && (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onBack}
          style={[
            backgrounds.primaryAction,
            {
              borderRadius: ms(statusLayout.buttonRadius),
              padding: ms(statusLayout.buttonPadding),
            },
          ]}
        >
          <Text style={[fonts.white, fonts.weight_700]}>Quay lại</Text>
        </TouchableOpacity>
      )}
    </PracticeScreen>
  );
}
