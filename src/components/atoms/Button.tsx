import type { StyleProp, TextStyle } from 'react-native';

import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  TouchableOpacityProps,
  View,
} from 'react-native';

import { useTheme } from '@/theme';

import { IconByVariant } from '@/components/atoms';
type ButtonProps = {
  readonly fullWidth?: boolean;
  readonly icon?: string;
  readonly loading?: boolean;
  readonly textColor?: string;
  readonly title: string;
  readonly titleStyle?: StyleProp<TextStyle>;
  readonly variant?: 'outline' | 'primary' | 'text';
} & TouchableOpacityProps;

function Button({
  disabled,
  fullWidth = false,
  icon = undefined,
  loading = false,
  style,
  textColor = undefined,
  title,
  titleStyle = undefined,
  variant = 'primary',
  ...props
}: ButtonProps) {
  const { colors, layout } = useTheme();

  const isPrimary = variant === 'primary';
  const isOutline = variant === 'outline';

  const getBackgroundColor = () => {
    if (disabled) return colors.gray100;
    if (isPrimary) return colors.primaryAction;
    return 'transparent';
  };

  const getTextColor = () => {
    if (disabled) return colors.gray400;
    if (textColor) return textColor;
    if (isPrimary) return colors.onPrimary;
    return colors.primaryAction;
  };

  const getBorder = () => {
    if (isOutline) {
      return {
        borderColor: disabled ? colors.gray100 : colors.primary,
        borderWidth: 1,
      };
    }
    return {};
  };

  return (
    <TouchableOpacity
      disabled={loading || !!disabled}
      style={[
        layout.row,
        layout.itemsCenter,
        layout.justifyCenter,
        {
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          backgroundColor: getBackgroundColor(),
          borderRadius: 54,
          minHeight: 47,
          paddingHorizontal: 20,
          paddingVertical: 10,
        },
        getBorder(),
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={getTextColor()} />
      ) : (
        <>
          {icon ? (
            <View style={{ marginRight: 8 }}>
              <IconByVariant path={icon} stroke={getTextColor()} />
            </View>
          ) : undefined}
          <Text
            style={[
              {
                color: getTextColor(),
                fontSize: 16,
                fontWeight: '600',
              },
              titleStyle,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

export default Button;
