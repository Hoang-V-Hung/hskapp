import type { ReactNode } from 'react';

import { Text, TouchableOpacity, View } from 'react-native';

import { ms, useControlSizes, useTheme } from '@/theme';

import IconButton from '@/components/atoms/IconButton';
import { StudyIcon } from '@/components/atoms/StudyIcon';
import { ScreenHeader } from '@/components/molecules';

import { PracticeProgress } from './PracticeUI';

const control = {
  actionFont: 14,
  disabledOpacity: 0.5,
  radius: 8,
  timerWidth: 54,
  title: 16,
};

type Props = {
  readonly completed: number;
  readonly disabled?: boolean;
  readonly onBack: () => void;
  readonly onOpenGrid: () => void;
  readonly onSubmit: () => void;
  readonly submitLabel?: string;
  readonly subtitle: string;
  readonly timer?: ReactNode;
  readonly title: string;
  readonly total: number;
};

export function PracticeHeader({
  completed,
  disabled = false,
  onBack,
  onOpenGrid,
  onSubmit,
  submitLabel = 'Nộp bài',
  subtitle,
  timer = undefined,
  title,
  total,
}: Props) {
  const { colors } = useTheme();
  const sizes = useControlSizes();
  return (
    <View style={{ backgroundColor: colors.white }}>
      <ScreenHeader
        onBack={onBack}
        rightElement={
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 2 }}>
            <IconButton
              accessibilityLabel="Danh sách câu hỏi"
              onPress={onOpenGrid}
              renderIcon={(size, color) => (
                <StudyIcon color={color} name="grid" size={size} />
              )}
            />
            <TouchableOpacity
              accessibilityRole="button"
              disabled={disabled}
              onPress={onSubmit}
              style={{
                alignItems: 'center',
                backgroundColor: colors.primaryAction,
                borderRadius: ms(control.radius),
                justifyContent: 'center',
                minHeight: sizes.touchTarget,
                opacity: disabled ? control.disabledOpacity : 1,
                paddingHorizontal: 8,
              }}
            >
              <Text
                style={{
                  color: colors.onPrimary,
                  fontSize: ms(control.actionFont),
                  fontWeight: '700',
                }}
              >
                {submitLabel}
              </Text>
            </TouchableOpacity>
          </View>
        }
        style={{ paddingBottom: 10, paddingHorizontal: 10, paddingTop: 8 }}
        subtitle={subtitle}
        title={title}
        titleColor={colors.inkNavy}
        titleNumberOfLines={2}
        titleStyle={{ fontSize: ms(control.title), letterSpacing: -0.35 }}
      />
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: 12,
          paddingBottom: 10,
          paddingHorizontal: 15,
        }}
      >
        <View style={{ flex: 1 }}>
          <PracticeProgress completed={completed} total={total} />
        </View>
        {timer ? (
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.blueTint,
              borderRadius: ms(6),
              flexShrink: 0,
              minWidth: ms(control.timerWidth),
              paddingHorizontal: ms(control.radius),
              paddingVertical: ms(4),
            }}
          >
            {timer}
          </View>
        ) : undefined}
      </View>
    </View>
  );
}
