import { useEffect } from 'react';
import { Text } from 'react-native';

import { useAuthForm } from '@/hooks/useAuthForm';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import { InputField } from '@/components/molecules';

import {
  getFormErrors,
  maxPasswordLength,
  validateNewPassword,
} from '@/services/auth/formErrors';
import { useResetPassword } from '@/services/auth/useAuth';
import { AppAlert } from '@/services/feedback/appAlert';

import { RecoveryScreen } from './RecoveryScreen';

const ResetPassword = ({
  navigation,
  route,
}: RootScreenProps<Paths.ResetPassword>) => {
  const backToLogin = () => {
    navigation.reset({ index: 0, routes: [{ name: Paths.Login }] });
  };
  const { errors, field, reset, setErrors, values } = useAuthForm();
  const routeHash = route?.params?.hash;
  const hash =
    typeof routeHash === 'string' &&
    routeHash.length > 0 &&
    routeHash.length <= 4096
      ? routeHash
      : undefined;
  const email = route?.params?.email;

  const { confirmPassword, password } = values;
  const resetPasswordMutation = useResetPassword();
  const isLoading = resetPasswordMutation.isPending;

  useEffect(reset, [hash, reset]);

  const handleReset = async () => {
    if (isLoading) return;
    if (!hash) {
      AppAlert.error(
        'Lỗi',
        'Liên kết đổi mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng thực hiện lại từ bước Quên mật khẩu.',
        [
          {
            onPress: () => {
              navigation.navigate(Paths.ForgotPassword);
            },
            text: 'Quay lại',
          },
        ],
      );
      return;
    }

    const nextErrors = validateNewPassword(password, confirmPassword, 'reset');
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    try {
      await resetPasswordMutation.mutateAsync({
        hash,
        password,
      });

      AppAlert.success(
        'Đổi mật khẩu thành công',
        'Mật khẩu của bạn đã được cập nhật thành công! Vui lòng đăng nhập với mật khẩu mới.',
        [{ onPress: backToLogin, text: 'Đăng nhập ngay' }],
      );
    } catch (error) {
      setErrors(
        await getFormErrors(
          error,
          'Không thể đổi mật khẩu. Liên kết có thể đã hết hạn.',
        ),
      );
    }
  };

  return (
    <RecoveryScreen
      description={
        hash ? (
          email ? (
            <>
              Tài khoản: <Text style={{ fontWeight: 'bold' }}>{email}</Text>.
              Vui lòng nhập mật khẩu mới bên dưới.
            </>
          ) : (
            'Vui lòng nhập mật khẩu mới cho tài khoản của bạn.'
          )
        ) : (
          'Liên kết thiếu mã đặt lại mật khẩu. Vui lòng yêu cầu một liên kết mới.'
        )
      }
      error={errors.form}
      loading={isLoading}
      onLogin={backToLogin}
      onSubmit={
        hash
          ? handleReset
          : () => {
              navigation.replace(Paths.ForgotPassword);
            }
      }
      submitTitle={hash ? 'Đổi mật khẩu' : 'Yêu cầu liên kết mới'}
      title="Khôi phục mật khẩu"
    >
      <InputField
        {...field('password')}
        containerStyle={{ marginBottom: 16 }}
        iconType="lock"
        maxLength={maxPasswordLength}
        placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
        secureTextEntry
      />
      <InputField
        {...field('confirmPassword')}
        iconType="lock"
        maxLength={maxPasswordLength}
        placeholder="Xác nhận mật khẩu mới"
        secureTextEntry
      />
    </RecoveryScreen>
  );
};
export default ResetPassword;
