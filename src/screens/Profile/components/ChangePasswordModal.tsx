import type { ChangePasswordDto } from '@/services/auth/types';

import React, { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { useAuthForm } from '@/hooks/useAuthForm';
import { hs, ms, useTheme, vs } from '@/theme';

import { Button } from '@/components/atoms';
import InputError from '@/components/atoms/InputError';
import { InputField } from '@/components/molecules';

import { getFormErrors, validateNewPassword } from '@/services/auth/formErrors';

interface ChangePasswordModalProps {
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (dto: ChangePasswordDto) => Promise<void>;
}

export function ChangePasswordModal({
  isSaving,
  onClose,
  onSubmit,
}: ChangePasswordModalProps) {
  const { colors } = useTheme();
  const { errors, field, reset, setErrors, values } = useAuthForm();
  const { confirmPassword, oldPassword, password } = values;
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  const pending = isSaving || submitting;

  const handleClose = () => {
    if (busy.current || isSaving) return;
    Keyboard.dismiss();
    onClose();
  };

  const handleSubmit = async () => {
    if (busy.current || isSaving) return;
    const nextErrors = validateNewPassword(password, confirmPassword, 'change');
    if (!oldPassword)
      nextErrors.oldPassword = 'Vui lòng nhập mật khẩu hiện tại.';
    if (!nextErrors.password && password !== password.trim())
      nextErrors.password =
        'Mật khẩu mới không được bắt đầu hoặc kết thúc bằng khoảng trắng.';
    else if (!nextErrors.password && password === oldPassword)
      nextErrors.password = 'Mật khẩu mới phải khác mật khẩu hiện tại.';
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    busy.current = true;
    setSubmitting(true);
    Keyboard.dismiss();
    try {
      await onSubmit({ oldPassword, password });
      reset();
    } catch (error) {
      setErrors(
        await getFormErrors(
          error,
          'Không thể đổi mật khẩu. Vui lòng kiểm tra kết nối và thử lại.',
        ),
      );
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={handleClose}
      transparent
      visible
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ backgroundColor: 'rgba(0,0,0,0.4)', flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: hs(24),
            paddingVertical: vs(24),
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            accessibilityViewIsModal
            style={{
              backgroundColor: colors.dialogBackground,
              borderRadius: ms(16),
              padding: ms(20),
            }}
          >
            <Text
              accessibilityRole="header"
              style={{
                color: colors.dialogText,
                fontSize: ms(20),
                fontWeight: '700',
                marginBottom: vs(8),
              }}
            >
              Đổi mật khẩu
            </Text>
            <Text
              style={{
                color: colors.dialogText,
                fontSize: ms(14),
                lineHeight: ms(20),
                marginBottom: vs(20),
              }}
            >
              Nhập mật khẩu hiện tại và mật khẩu mới cho tài khoản của bạn.
            </Text>
            {(
              [
                ['oldPassword', 'Mật khẩu hiện tại'],
                ['password', 'Mật khẩu mới'],
                ['confirmPassword', 'Xác nhận mật khẩu mới'],
              ] as const
            ).map(([name, label]) => (
              <View
                key={name}
                style={{
                  marginBottom: vs(name === 'confirmPassword' ? 20 : 16),
                }}
              >
                <Text
                  style={{
                    color: colors.dialogText,
                    fontSize: ms(14),
                    fontWeight: '600',
                    marginBottom: vs(6),
                  }}
                >
                  {label}
                </Text>
                <InputField
                  {...field(name)}
                  accessibilityLabel={label}
                  autoCapitalize="none"
                  autoComplete={
                    name === 'oldPassword' ? 'current-password' : 'new-password'
                  }
                  autoCorrect={false}
                  editable={!pending}
                  onSubmitEditing={
                    name === 'confirmPassword' ? handleSubmit : undefined
                  }
                  returnKeyType={
                    name === 'confirmPassword' ? 'done' : undefined
                  }
                  secureTextEntry
                  style={{ borderColor: colors.dialogBorder, height: 48 }}
                  textColor={colors.dialogText}
                  textContentType={
                    name === 'oldPassword' ? 'password' : 'newPassword'
                  }
                />
                {name === 'password' && (
                  <Text
                    style={{
                      color: colors.dialogText,
                      fontSize: ms(12),
                      marginTop: vs(6),
                    }}
                  >
                    Tối thiểu 6 ký tự.
                  </Text>
                )}
              </View>
            ))}
            <InputError message={errors.form} />
            <View style={{ flexDirection: 'row', gap: hs(10) }}>
              <Button
                accessibilityRole="button"
                disabled={pending}
                onPress={handleClose}
                style={{
                  borderColor: colors.dialogBorder,
                  borderRadius: ms(12),
                  flex: 1,
                }}
                textColor={colors.dialogText}
                title="Hủy"
                variant="outline"
              />
              <Button
                accessibilityLabel="Lưu mật khẩu mới"
                accessibilityRole="button"
                loading={pending}
                onPress={handleSubmit}
                style={{ borderRadius: ms(12), flex: 1 }}
                title="Lưu mật khẩu"
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
