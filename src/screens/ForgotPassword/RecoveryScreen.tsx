import type { PropsWithChildren, ReactNode } from 'react';

import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useTheme } from '@/theme';

import { Button, Logo } from '@/components/atoms';
import InputError from '@/components/atoms/InputError';
import { SafeScreen } from '@/components/templates';

type Props = PropsWithChildren<{
  readonly description: ReactNode;
  readonly error?: string;
  readonly loading: boolean;
  readonly onLogin: () => void;
  readonly onSubmit: () => void;
  readonly submitTitle: string;
  readonly title: string;
}>;

export function RecoveryScreen({
  children = undefined,
  description,
  error = undefined,
  loading,
  onLogin,
  onSubmit,
  submitTitle,
  title,
}: Props) {
  const { fonts, layout } = useTheme();
  const secondary = { color: '#6B7280', fontSize: 14 };
  return (
    <SafeScreen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={layout.flex_1}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingBottom: 20,
            paddingHorizontal: 24,
            paddingTop: 40,
          }}
        >
          <View style={{ flexDirection: 'row', marginBottom: 40 }}>
            <Logo variant="primary" />
          </View>
          <View style={{ marginBottom: 40 }}>
            <Text
              style={[
                fonts.bold,
                { color: '#111827', fontSize: 24, marginBottom: 8 },
              ]}
            >
              {title}
            </Text>
            <Text style={[secondary, { lineHeight: 20 }]}>{description}</Text>
          </View>
          <View style={{ marginBottom: 24 }}>
            {children}
            <InputError message={error} />
          </View>
          <Button
            fullWidth
            loading={loading}
            onPress={onSubmit}
            title={submitTitle}
            variant="primary"
          />
          <TouchableOpacity
            accessibilityRole="button"
            onPress={onLogin}
            style={{ alignItems: 'center', marginTop: 24 }}
          >
            <Text style={[secondary, { fontWeight: '600' }]}>
              Quay lại đăng nhập
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}
