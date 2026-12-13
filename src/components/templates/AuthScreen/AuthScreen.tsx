import type { PropsWithChildren } from 'react';

import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { Button, Logo } from '@/components/atoms';
import InputError from '@/components/atoms/InputError';
import { AuthDivider, GoogleSignInButton } from '@/components/molecules';

import SafeScreen from '../SafeScreen/SafeScreen';
import AuthArtwork from './AuthArtwork';

const sizes = {
  artworkRatio: 0.56,
  gutterRatio: 0.065,
  lineHeightRatio: 1.25,
  logoRatio: 0.14,
  maxLogo: 62,
  maxSubtitle: 16,
  maxTitle: 31,
  maxWidth: 480,
  minSubtitle: 14,
  minTitle: 23,
  shortHeight: 700,
  subtitleRatio: 0.041,
  titleRatio: 0.07,
};

type Props = PropsWithChildren<{
  readonly error?: string;
  readonly googleBusy: boolean;
  readonly mode: 'login' | 'register';
  readonly onForgotPassword?: () => void;
  readonly onGoogle: () => void;
  readonly onSubmit: () => void;
  readonly onSwitch: () => void;
  readonly submitting: boolean;
}>;

export default function AuthScreen({
  children = undefined,
  error = undefined,
  googleBusy,
  mode,
  onForgotPassword = undefined,
  onGoogle,
  onSubmit,
  onSwitch,
  submitting,
}: Props) {
  const { backgrounds, components, fonts, layout } = useTheme();
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const contentWidth = Math.min(
    width - insets.left - insets.right,
    sizes.maxWidth,
  );
  const shortScreen = height - insets.top - insets.bottom < sizes.shortHeight;
  const compact = mode === 'register';
  const form = compact
    ? { beforeButton: 22, buttonHeight: 46, fieldGap: 16 }
    : { beforeButton: 18, buttonHeight: 48, fieldGap: 20 };
  const spacing = shortScreen
    ? { afterLogo: 18, afterTitle: 16, beforeButton: 14, top: 12 }
    : {
        afterLogo: 26,
        afterTitle: 22,
        beforeButton: form.beforeButton,
        top: 24,
      };
  const padding = Math.round(contentWidth * sizes.gutterRatio);
  const busy = submitting || googleBusy;
  const titleSize = Math.min(
    sizes.maxTitle,
    Math.max(sizes.minTitle, contentWidth * sizes.titleRatio),
  );
  return (
    <SafeScreen style={backgrounds.white}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={layout.flex_1}
      >
        <ScrollView
          contentContainerStyle={[
            layout.itemsCenter,
            layout.justifyCenter,
            { flexGrow: 1 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              layout.fullWidth,
              {
                flexGrow: 1,
                maxWidth: sizes.maxWidth,
                paddingBottom: 8,
                paddingTop: spacing.top,
              },
            ]}
          >
            <View
              style={{
                marginBottom: spacing.afterLogo,
                paddingHorizontal: padding,
              }}
            >
              <AuthArtwork width={contentWidth * sizes.artworkRatio} />
              <Logo
                size={Math.min(sizes.maxLogo, contentWidth * sizes.logoRatio)}
                variant="brand"
              />
            </View>
            <View style={{ paddingHorizontal: padding }}>
              <Text
                accessibilityRole="header"
                style={[
                  fonts.ink,
                  fonts.weight_800,
                  {
                    fontSize: titleSize,
                    includeFontPadding: false,
                    letterSpacing: -0.6,
                    lineHeight: titleSize * sizes.lineHeightRatio,
                  },
                ]}
              >
                {compact ? 'Tạo tài khoản' : 'Chào mừng bạn trở lại!'}
              </Text>
              <Text
                style={[
                  fonts.inkMuted,
                  {
                    fontSize: Math.max(
                      sizes.minSubtitle,
                      Math.min(
                        sizes.maxSubtitle,
                        contentWidth * sizes.subtitleRatio,
                      ),
                    ),
                    includeFontPadding: false,
                    lineHeight: 22,
                    marginBottom: spacing.afterTitle,
                    marginTop: 5,
                  },
                ]}
              >
                {compact
                  ? 'Bắt đầu hành trình học tiếng Trung của\u00A0bạn.'
                  : 'Đăng nhập để tiếp tục học tiếng Trung.'}
              </Text>
              <View style={{ rowGap: form.fieldGap }}>{children}</View>
              <InputError message={error} />
              {onForgotPassword ? (
                <TouchableOpacity
                  accessibilityRole="link"
                  disabled={busy}
                  onPress={onForgotPassword}
                  style={[
                    layout.justifyCenter,
                    { alignSelf: 'flex-end', minHeight: 44 },
                  ]}
                >
                  <Text
                    style={[
                      components.authLink,
                      { fontSize: 15, fontWeight: '600' },
                    ]}
                  >
                    Quên mật khẩu?
                  </Text>
                </TouchableOpacity>
              ) : undefined}
              <Button
                accessibilityRole="button"
                accessibilityState={{ busy: submitting, disabled: busy }}
                disabled={googleBusy}
                fullWidth
                loading={submitting}
                onPress={onSubmit}
                style={{
                  borderRadius: 13,
                  marginTop: spacing.beforeButton,
                  minHeight: form.buttonHeight,
                }}
                title={compact ? 'Đăng ký' : 'Đăng nhập'}
                titleStyle={{ fontSize: 18, fontWeight: '700' }}
              />
              <AuthDivider compact={compact} />
              <GoogleSignInButton
                disabled={busy}
                loading={googleBusy}
                minHeight={form.buttonHeight}
                onPress={onGoogle}
              />
            </View>
            <TouchableOpacity
              accessibilityRole="link"
              disabled={busy}
              onPress={onSwitch}
              style={[
                layout.justifyCenter,
                {
                  alignSelf: 'center',
                  marginTop: 10,
                  minHeight: 44,
                  paddingHorizontal: padding,
                },
              ]}
            >
              <Text style={[fonts.inkMuted, fonts.size_16, fonts.alignCenter]}>
                {compact ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
                <Text style={components.authLink}>
                  {compact ? 'Đăng nhập' : 'Đăng ký'}
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}
