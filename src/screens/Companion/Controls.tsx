/* eslint-disable no-magic-numbers -- Component dimensions, typography and progress percentages. */
import type { ReactNode } from 'react';

import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

import Button from '@/components/atoms/Button';
import { StudyIcon, type StudyIconName } from '@/components/atoms/StudyIcon';

import { formatLT } from '@/services/companions';

export const ui = StyleSheet.create({
  center: { alignItems: 'center', gap: 8 },
  fill: { flex: 1, minWidth: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  line: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  raised: { boxShadow: '0 3px 9px rgba(43, 126, 195, 0.10)' },
  spread: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  stack: { gap: 11 },
});
export function Action({
  danger = false,
  disabled = false,
  label = undefined,
  loading = false,
  onPress,
  outline = false,
  small = false,
  title,
}: {
  readonly danger?: boolean;
  readonly disabled?: boolean;
  readonly label?: string;
  readonly loading?: boolean;
  readonly onPress: () => void;
  readonly outline?: boolean;
  readonly small?: boolean;
  readonly title: string;
}) {
  const { colors } = useTheme();
  const { fontScale, width } = useWindowDimensions();
  const compact = width / fontScale < 370;
  return (
    <Button
      accessibilityLabel={label ?? title}
      accessibilityRole="button"
      disabled={disabled}
      fullWidth={!small}
      loading={loading}
      onPress={onPress}
      style={{
        alignSelf: small ? 'center' : 'stretch',
        borderRadius: small ? 13 : 16,
        minHeight: small ? 40 : 45,
        paddingHorizontal: small ? (compact ? 8 : 13) : 16,
        paddingVertical: small ? 6 : 9,
        ...(disabled
          ? {
              backgroundColor: colors.gray100,
              borderColor: colors.gray100,
            }
          : outline
            ? { backgroundColor: colors.white }
            : ui.raised),
        ...(danger ? { borderColor: colors.redBorder } : {}),
      }}
      textColor={danger ? colors.red500 : undefined}
      title={title}
      titleStyle={{
        flexShrink: 1,
        fontSize: small ? (compact ? 13 : 14) : 17,
        fontWeight: '800',
        textAlign: 'center',
      }}
      variant={outline || danger ? 'outline' : 'primary'}
    />
  );
}
export function Choice({
  active,
  children,
  label,
  onPress,
}: {
  readonly active: boolean;
  readonly children: ReactNode;
  readonly label: string;
  readonly onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: active ? colors.blueTint : colors.white,
        ...ui.raised,
        borderColor: active ? colors.primary : colors.blueBorder,
        borderRadius: 16,
        borderWidth: active ? 1.5 : 1,
        flex: 1,
        gap: 2,
        justifyContent: 'center',
        minHeight: 41,
        minWidth: 0,
        opacity: pressed ? 0.72 : 1,
        paddingHorizontal: 3,
        paddingVertical: 6,
      })}
    >
      {children}
    </Pressable>
  );
}
export function Detail({
  art = undefined,
  children = undefined,
  compact = false,
  detail = undefined,
  icon = undefined,
  title,
}: {
  readonly art?: ReactNode;
  readonly children?: ReactNode;
  readonly compact?: boolean;
  readonly detail?: string;
  readonly icon?: StudyIconName;
  readonly title: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={[ui.line, { gap: compact ? 8 : 9 }]}>
      {art ??
        (icon ? (
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.blueTint,
              borderRadius: 24,
              height: 44,
              justifyContent: 'center',
              width: 44,
            }}
          >
            <StudyIcon color={colors.primary} name={icon} size={25} />
          </View>
        ) : undefined)}
      <View style={[ui.fill, { gap: 3 }]}>
        <Label bold size={compact ? 14 : 17}>
          {title}
        </Label>
        {!!detail && <Label size={compact ? 12 : 14}>{detail}</Label>}
      </View>
      {children}
    </View>
  );
}
export function Gem({ size = 22 }: { readonly size?: number }) {
  const { colors } = useTheme();
  return (
    <Svg height={size} viewBox="0 0 32 32" width={size}>
      <Path d="M1 12 8 4h16l7 8-15 17Z" fill={colors.primary} />
      <Path d="M1 12 8 4h16l7 8Z" fill={colors.duelAqua} />
      <Path d="M1 12h8l7 17Zm30 0h-8l-7 17Z" fill={colors.heroBlue} />
      <Path d="m10 12 6-8 6 8-6 17Z" fill={colors.accentCyan} />
      <Path d="M10 12 16 4l6 8Z" fill={colors.white} />
      <Path d="m22 12 9 0-15 17Z" fill={colors.heroBlue} />
    </Svg>
  );
}
export function Label({
  bold = false,
  center = false,
  children,
  color = undefined,
  size = 14,
}: {
  readonly bold?: boolean;
  readonly center?: boolean;
  readonly children: ReactNode;
  readonly color?: string;
  readonly size?: number;
}) {
  const { colors } = useTheme();
  return (
    <Text
      style={{
        color: color ?? (bold ? colors.inkNavy : colors.dialogText),
        flexShrink: 1,
        fontSize: size,
        fontWeight: bold ? '800' : '500',
        includeFontPadding: false,
        lineHeight: Math.ceil(size * 1.29),
        textAlign: center ? 'center' : 'left',
      }}
    >
      {children}
    </Text>
  );
}
export function Meter({
  fraction,
  label = undefined,
  percent = false,
}: {
  readonly fraction: number;
  readonly label?: string;
  readonly percent?: boolean;
}) {
  const { colors } = useTheme();
  const value = Number.isFinite(fraction)
    ? Math.min(100, Math.max(0, fraction * 100))
    : 0;
  const rounded = Math.floor(value);
  const inside = value > 76;
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="progressbar"
      accessibilityValue={{ max: 100, min: 0, now: rounded }}
      style={{
        backgroundColor: colors.duelSky,
        borderRadius: 12,
        height: percent ? 20 : 10,
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {value > 0 && (
        <View
          style={{
            backgroundColor: colors.primary,
            borderRadius: 12,
            height: '100%',
            overflow: 'hidden',
            width: `${value}%`,
          }}
        >
          <Svg height="100%" width="100%">
            <Defs>
              <LinearGradient id="bar" x1="0%" x2="100%" y1="0%" y2="0%">
                <Stop offset="0%" stopColor={colors.primary} />
                <Stop offset="33%" stopColor={colors.accentCyan} />
                <Stop offset="100%" stopColor={colors.blueAccent} />
              </LinearGradient>
            </Defs>
            <Rect fill="url(#bar)" height="100%" width="100%" />
          </Svg>
        </View>
      )}
      {percent ? (
        <View
          style={{
            position: 'absolute',
            ...(inside
              ? { paddingRight: 8, right: `${100 - value}%` }
              : { left: `${value}%`, paddingLeft: 6 }),
          }}
        >
          <Label bold color={inside ? colors.white : colors.inkNavy} size={13}>
            {rounded}%
          </Label>
        </View>
      ) : undefined}
    </View>
  );
}
export function Panel({
  children,
  compact = false,
  tint = undefined,
}: {
  readonly children: ReactNode;
  readonly compact?: boolean;
  readonly tint?: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        backgroundColor: tint ?? colors.white,
        ...ui.raised,
        borderColor: colors.blueBorder,
        borderRadius: 17,
        borderWidth: 1,
        gap: compact ? 8 : 10,
        paddingHorizontal: compact ? 9 : 13,
        paddingVertical: compact ? 8 : 11,
      }}
    >
      {children}
    </View>
  );
}
export function Tabs<T extends string>({
  onSelect,
  underline = false,
  value,
  values,
}: {
  readonly onSelect: (tab: T) => void;
  readonly underline?: boolean;
  readonly value: T;
  readonly values: readonly (readonly [T, string])[];
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        backgroundColor: underline ? colors.primaryLight : colors.blueTint,
        borderRadius: underline ? 16 : 22,
        flexDirection: 'row',
        marginTop: underline ? -6 : 0,
        padding: underline ? 0 : 1,
      }}
    >
      {values.map(([key, title], index) => (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: value === key }}
          key={key}
          onPress={() => {
            onSelect(key);
          }}
          style={{
            alignItems: 'center',
            backgroundColor:
              key === value && !underline
                ? colors.primaryAction
                : 'transparent',
            borderRadius: 20,
            flex: 1,
            justifyContent: 'center',
            minHeight: underline ? 39 : 40,
            paddingVertical: 5,
          }}
        >
          {index > 0 &&
            !underline &&
            key !== value &&
            values[index - 1][0] !== value && (
              <View
                style={{
                  backgroundColor: colors.blueBorder,
                  height: 14,
                  left: 0,
                  position: 'absolute',
                  width: 1,
                }}
              />
            )}
          <Label
            bold={key === value}
            center
            color={
              key === value
                ? underline
                  ? colors.primaryAction
                  : colors.onPrimary
                : colors.dialogText
            }
            size={values.length > 3 ? 14 : 15}
          >
            {title}
          </Label>
          {underline && key === value ? (
            <View
              style={{
                backgroundColor: colors.primary,
                borderRadius: 3,
                bottom: 0,
                height: 4,
                position: 'absolute',
                width: '58%',
              }}
            />
          ) : undefined}
        </Pressable>
      ))}
    </View>
  );
}
export function Wallet({
  amount,
  onPress,
}: {
  readonly amount: number;
  readonly onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityLabel={'Linh Thạch, ' + formatLT(amount)}
      accessibilityRole="button"
      onPress={onPress}
      style={[
        ui.line,
        {
          backgroundColor: colors.blueTint,
          borderRadius: 18,
          ...ui.raised,
          gap: 5,
          minHeight: 36,
          paddingHorizontal: 12,
        },
      ]}
    >
      <Gem />
      <Label bold color={colors.primaryAction} size={15}>
        {formatLT(amount)}
      </Label>
    </Pressable>
  );
}
