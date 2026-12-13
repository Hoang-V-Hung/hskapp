import { useState } from 'react';
import {
  StyleProp,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme';

import InputError from '@/components/atoms/InputError';

export type InputIconType = 'lock' | 'mail' | 'user';

type InputFieldProps = {
  readonly compact?: boolean;
  readonly containerStyle?: StyleProp<ViewStyle>;
  readonly error?: string;
  readonly iconType?: InputIconType;
  readonly label?: string;
  readonly passwordLabel?: string;
  readonly textColor?: string;
} & TextInputProps;

function Icon({
  color,
  type,
}: {
  readonly color: string;
  readonly type: InputIconType;
}) {
  switch (type) {
    case 'lock': {
      return (
        <Svg
          fill="none"
          height={24}
          stroke={color}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          viewBox="0 0 24 24"
          width={24}
        >
          <Rect
            height={11}
            rx={2}
            ry={2}
            transform="translate(3 11)"
            width={18}
          />
          <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </Svg>
      );
    }
    case 'mail': {
      return (
        <Svg
          fill="none"
          height={24}
          stroke={color}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          viewBox="0 0 24 24"
          width={24}
        >
          <Rect height={16} rx={2} transform="translate(2 4)" width={20} />
          <Path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </Svg>
      );
    }
    case 'user': {
      return (
        <Svg
          fill="none"
          height={24}
          stroke={color}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          viewBox="0 0 24 24"
          width={24}
        >
          <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <Circle cx={12} cy={7} r={4} />
        </Svg>
      );
    }
    default: {
      return undefined;
    }
  }
}

const sizes = {
  compact: 42,
  defaultHeight: 56,
  defaultRadius: 12,
  defaultText: 14,
  labelGap: 7,
  padding: 14,
  radius: 10,
  regular: 50,
  text: 16,
};

function InputField({
  compact = false,
  containerStyle = undefined,
  error = undefined,
  iconType = undefined,
  label = undefined,
  onBlur,
  onFocus,
  passwordLabel = 'mật khẩu',
  secureTextEntry,
  style,
  textColor = undefined,
  ...props
}: InputFieldProps) {
  const { colors, fonts, layout } = useTheme();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const foreground = textColor ?? colors.ink;
  const showToggle = !!label && secureTextEntry;
  const border = label ? colors.fieldBorder : colors.gray200;
  return (
    <View style={[layout.fullWidth, containerStyle]}>
      {label ? (
        <Text
          style={[
            fonts.ink,
            fonts.weight_700,
            {
              fontSize: 16,
              includeFontPadding: false,
              lineHeight: 20,
              marginBottom: compact ? 4 : sizes.labelGap,
            },
          ]}
        >
          {label}
        </Text>
      ) : undefined}
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          {
            backgroundColor: label ? colors.primaryLight : colors.white,
            borderColor: focused ? colors.primary : border,
            borderRadius: label ? sizes.radius : sizes.defaultRadius,
            borderWidth: 1,
            minHeight: label
              ? compact
                ? sizes.compact
                : sizes.regular
              : sizes.defaultHeight,
            paddingLeft: 14,
            paddingRight: showToggle ? 0 : sizes.padding,
          },
          style,
          error ? { borderColor: colors.red500 } : undefined,
        ]}
      >
        {iconType ? (
          <View style={{ marginRight: 12 }}>
            <Icon color={foreground} type={iconType} />
          </View>
        ) : undefined}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.inkMuted}
          selectionColor={colors.primary}
          style={[
            layout.flex_1,
            {
              alignSelf: 'stretch',
              color: foreground,
              fontSize: label ? sizes.text : sizes.defaultText,
              paddingHorizontal: 0,
              paddingVertical: 8,
            },
          ]}
          {...props}
          accessibilityHint={error ?? props.accessibilityHint}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          secureTextEntry={secureTextEntry ? !visible : undefined}
        />
        {showToggle ? (
          <TouchableOpacity
            accessibilityLabel={(visible ? 'Ẩn ' : 'Hiện ') + passwordLabel}
            accessibilityRole="button"
            disabled={props.editable === false}
            hitSlop={{ bottom: 2, top: 2 }}
            onPress={() => {
              setVisible((value) => !value);
            }}
            style={[
              layout.itemsCenter,
              layout.justifyCenter,
              { alignSelf: 'stretch', minHeight: 40, width: 48 },
            ]}
          >
            <Svg
              fill="none"
              height={23}
              stroke={foreground}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              viewBox="0 0 24 24"
              width={23}
            >
              <Path d="M1.5 12s3.8-7 10.5-7 10.5 7 10.5 7-3.8 7-10.5 7S1.5 12 1.5 12Z" />
              <Circle cx={12} cy={12} r={2.75} />
              {visible ? <Path d="M3 3l18 18" /> : undefined}
            </Svg>
          </TouchableOpacity>
        ) : undefined}
      </View>
      <InputError message={error} />
    </View>
  );
}

export default InputField;
