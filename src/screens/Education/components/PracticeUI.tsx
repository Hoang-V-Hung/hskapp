import type { ReactNode } from 'react';

import { Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { ms, useTheme, vs } from '@/theme';

import { StudyIcon, type StudyIconName } from '@/components/atoms/StudyIcon';

type ProgressProps = {
  readonly completed: number;
  readonly total: number;
};

const compactButton = { font: 14, icon: 20, padding: 9, radius: 10 };
const regularButton = { font: 16, icon: 16, padding: 12, radius: 8 };

type ActionProps = {
  readonly disabled?: boolean;
  readonly icon?: StudyIconName;
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: 'accent' | 'light' | 'outline' | 'primary';
};

export function PracticeAction({
  disabled = false,
  icon = undefined,
  label,
  onPress,
  variant = 'primary',
}: ActionProps) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const primary = variant === 'primary';
  const outlined = variant === 'outline';
  const compact = !primary && !outlined;
  const accent = variant === 'accent';
  const textColor = primary
    ? colors.onPrimary
    : accent
      ? colors.blueAccent
      : compact && icon
        ? colors.inkMuted
        : colors.inkNavy;
  const sizes = compact ? compactButton : regularButton;
  const graphic = icon ? (
    <StudyIcon
      color={outlined ? colors.inkMuted : textColor}
      name={icon}
      size={ms(sizes.icon)}
    />
  ) : undefined;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        layout.flex_1,
        layout.row,
        layout.itemsCenter,
        layout.justifyCenter,
        {
          borderRadius: compact ? sizes.radius : ms(sizes.radius),
          gap: 6,
          minHeight: 44,
          paddingHorizontal: 4,
          paddingVertical: compact ? sizes.padding : vs(sizes.padding),
        },
        primary && backgrounds.primaryAction,
        outlined && { borderColor: colors.fieldBorder, borderWidth: 1 },
        compact && (accent ? backgrounds.blueTint : backgrounds.primaryLight),
        disabled && { opacity: 0.5 },
      ]}
    >
      {!primary && graphic}
      <Text
        style={[
          fonts.alignCenter,
          compact && icon ? fonts.weight_600 : fonts.weight_700,
          { color: textColor, flexShrink: 1, fontSize: ms(sizes.font) },
        ]}
      >
        {label}
      </Text>
      {primary ? graphic : undefined}
    </TouchableOpacity>
  );
}

export function PracticePanel({
  children,
  summary = false,
}: {
  readonly children: ReactNode;
  readonly summary?: boolean;
}) {
  const { backgrounds, colors } = useTheme();
  return (
    <View
      style={[
        backgrounds.white,
        {
          borderColor: colors.fieldBorder,
          borderRadius: 13,
          borderWidth: 1,
          gap: 9,
          marginBottom: 11,
          paddingHorizontal: 14,
          paddingVertical: 12,
        },
        summary && {
          borderColor: colors.panelBorder,
          elevation: 2,
          gap: 15,
          paddingVertical: 17,
          shadowColor: colors.primaryAction,
          shadowOffset: { height: 2, width: 0 },
          shadowOpacity: 0.09,
          shadowRadius: 5,
        },
      ]}
    >
      {children}
    </View>
  );
}

const radius = 33;
const circumference = 2 * Math.PI * radius;
const full = 100;
const summaryHeight = 10;

export function PracticeFooter({
  completed,
  message = undefined,
  onSubmit,
  submitLabel,
  total,
  unit = 'mục',
}: ProgressProps & {
  readonly message?: string;
  readonly onSubmit: () => void;
  readonly submitLabel: string;
  readonly unit?: string;
}) {
  const { backgrounds, fonts, layout } = useTheme();
  return (
    <PracticePanel summary>
      <Text
        style={[
          fonts.inkNavy,
          fonts.alignCenter,
          { fontSize: 15, lineHeight: 22 },
        ]}
      >
        {message ?? (
          <>
            Đã làm{' '}
            <Text style={fonts.weight_700}>
              {completed}/{total}
            </Text>{' '}
            {unit} · Còn{' '}
            <Text style={fonts.weight_700}>{total - completed}</Text> chưa làm
          </>
        )}
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onSubmit}
        style={[
          backgrounds.primaryAction,
          layout.itemsCenter,
          layout.justifyCenter,
          {
            alignSelf: 'center',
            borderRadius: 9,
            maxWidth: 300,
            minHeight: 46,
            padding: 10,
            width: '64%',
          },
        ]}
      >
        <Text style={[fonts.weight_700, fonts.white, { fontSize: 18 }]}>
          {submitLabel}
        </Text>
      </TouchableOpacity>
    </PracticePanel>
  );
}

export function PracticeHint({ children }: { readonly children: ReactNode }) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        backgrounds.blueTint,
        {
          borderRadius: 12,
          gap: 11,
          marginBottom: 11,
          minHeight: 42,
          paddingHorizontal: 14,
          paddingVertical: 9,
        },
      ]}
    >
      <StudyIcon color={colors.primary} name="info" size={22} />
      <Text
        style={[fonts.inkNavy, layout.flex_1, { fontSize: 14, lineHeight: 20 }]}
      >
        {children}
      </Text>
    </View>
  );
}

export function PracticeProgress({
  completed,
  label = 'mục đã làm',
  summary = false,
  total,
}: { readonly label?: string; readonly summary?: boolean } & ProgressProps) {
  const { colors, fonts, layout } = useTheme();
  const fraction = total > 0 ? Math.min(1, Math.max(0, completed / total)) : 0;
  const bar = (
    <View
      accessibilityLabel="Tiến độ làm bài"
      accessibilityRole="progressbar"
      accessibilityValue={{ max: total, min: 0, now: completed }}
      accessible
      style={{
        backgroundColor: colors.practiceTrack,
        borderRadius: 6,
        height: summary ? summaryHeight : 6,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          backgroundColor: colors.primary,
          borderRadius: 6,
          height: '100%',
          width: `${fraction * full}%`,
        }}
      />
    </View>
  );
  if (!summary) return bar;
  return (
    <View style={[layout.row, layout.itemsCenter, { gap: 16 }]}>
      <View
        style={[
          layout.itemsCenter,
          layout.justifyCenter,
          { height: 76, width: 76 },
        ]}
      >
        <Svg
          accessible={false}
          height={76}
          style={{ position: 'absolute' }}
          viewBox="0 0 76 76"
          width={76}
        >
          <Circle
            cx={38}
            cy={38}
            fill="none"
            r={radius}
            stroke={colors.practiceTrack}
            strokeWidth={8}
          />
          {fraction > 0 && (
            <Circle
              cx={38}
              cy={38}
              fill="none"
              r={radius}
              stroke={colors.primary}
              strokeDasharray={[circumference, circumference]}
              strokeDashoffset={circumference * (1 - fraction)}
              strokeLinecap="round"
              strokeWidth={8}
              transform="rotate(-90 38 38)"
            />
          )}
        </Svg>
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[
            fonts.inkMuted,
            fonts.weight_700,
            { fontSize: 18, maxWidth: 52 },
          ]}
        >
          {completed}/{total}
        </Text>
      </View>
      <View style={[layout.flex_1, { gap: 12 }]}>
        <Text style={[fonts.inkNavy, fonts.size_16, fonts.weight_700]}>
          {completed}/{total} {label}
        </Text>
        {bar}
      </View>
    </View>
  );
}

export const practiceContent = {
  alignSelf: 'center',
  maxWidth: 720,
  padding: 10,
  width: '100%',
} as const;

export function PracticeImageHint() {
  const { colors, fonts, layout } = useTheme();
  return (
    <View style={[layout.row, layout.itemsCenter, { gap: 6, marginTop: 10 }]}>
      <StudyIcon color={colors.primary} name="search" size={17} />
      <Text style={[fonts.primaryAction, { flexShrink: 1, fontSize: 13 }]}>
        Chạm vào hình để phóng to
      </Text>
    </View>
  );
}

export function PracticeNumber({ index }: { readonly index: number }) {
  const { backgrounds, fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.itemsCenter,
        layout.justifyCenter,
        backgrounds.practiceTrack,
        { borderRadius: 18, height: 32, minWidth: 32, paddingHorizontal: 5 },
      ]}
    >
      <Text style={[fonts.inkNavy, fonts.weight_800, { fontSize: 17 }]}>
        {index}
      </Text>
    </View>
  );
}

export function PracticeQuestionRow({
  action,
  children,
  index,
}: {
  readonly action: ReactNode;
  readonly children: ReactNode;
  readonly index: number;
}) {
  const { layout } = useTheme();
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        {
          gap: 8,
          marginBottom: -4,
          marginRight: -8,
          marginTop: -6,
          minHeight: 44,
        },
      ]}
    >
      <PracticeNumber index={index} />
      {children}
      {action}
    </View>
  );
}
