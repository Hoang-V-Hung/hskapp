import type { ReactNode } from 'react';

import { useEffect, useRef } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { useReducedMotion } from '@/navigation/useReducedMotion';
import { ms, useControlSizes, useTheme } from '@/theme';

import { DialogFrame } from '@/components/molecules/DialogFrame';

interface Props {
  buttons: { onPress: () => void; secondary?: boolean; text: string }[];
  children?: ReactNode;
  message?: string;
  onClose?: () => void;
  title: string;
  visible: boolean;
}

export default function ConfirmationDialog({
  buttons,
  children,
  message,
  onClose,
  title,
  visible,
}: Props) {
  const { colors } = useTheme();
  const { fontScale, height, width } = useWindowDimensions();
  const sizes = useControlSizes();
  const reducedMotion = useReducedMotion();
  const pressed = useRef(false);
  useEffect(() => {
    if (visible) {
      pressed.current = false;
      Keyboard.dismiss();
    }
  }, [visible]);
  const stacked =
    width < 340 ||
    fontScale > 1.3 ||
    buttons.length > 2 ||
    buttons.some((button) => button.text.length > 20);
  const act = (callback?: () => void) => {
    if (!callback || pressed.current) return;
    pressed.current = true;
    callback();
  };
  return (
    <DialogFrame
      animationType={reducedMotion ? 'none' : 'fade'}
      onClose={() => {
        act(onClose);
      }}
      overlayStyle={{ paddingHorizontal: '7.5%', paddingVertical: 48 }}
      panelStyle={{
        borderRadius: ms(16),
        maxHeight: Math.max(160, height - 96),
        maxWidth: 420,
        padding: ms(24),
        width: '100%',
      }}
      shadeOpacity={0.4}
      testID="app-alert"
      visible={visible}
    >
      <ScrollView bounces={false} style={{ flexShrink: 1 }}>
        <Text
          accessibilityRole="header"
          style={{
            color: colors.dialogText,
            fontSize: ms(18),
            fontWeight: '700',
            lineHeight: ms(26),
            textAlign: 'center',
          }}
        >
          {title}
        </Text>
        {!!message && (
          <Text
            style={{
              color: colors.dialogText,
              fontSize: ms(14),
              lineHeight: ms(22),
              marginTop: ms(14),
              textAlign: 'center',
            }}
          >
            {message}
          </Text>
        )}
        {children}
        <View
          style={{
            flexDirection: stacked ? 'column' : 'row',
            gap: ms(16),
            marginTop: ms(24),
          }}
        >
          {buttons.map((button, index) => (
            <Pressable
              accessibilityRole="button"
              key={index}
              onPress={() => {
                act(button.onPress);
              }}
              style={({ pressed: down }) => ({
                alignItems: 'center',
                backgroundColor: button.secondary
                  ? colors.dialogBackground
                  : colors.primaryAction,
                borderColor: button.secondary
                  ? colors.dialogBorder
                  : colors.primaryAction,
                borderRadius: ms(12),
                borderWidth: 1,
                flex: stacked ? undefined : 1,
                justifyContent: 'center',
                minHeight: sizes.touchTarget,
                opacity: down ? 0.75 : 1,
                paddingHorizontal: ms(10),
                paddingVertical: ms(12),
              })}
              testID={`app-alert-button-${index}`}
            >
              <Text
                style={{
                  color: button.secondary
                    ? colors.dialogText
                    : colors.onPrimary,
                  fontSize: ms(14),
                  fontWeight: '700',
                  lineHeight: ms(20),
                  textAlign: 'center',
                }}
              >
                {button.text}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </DialogFrame>
  );
}
