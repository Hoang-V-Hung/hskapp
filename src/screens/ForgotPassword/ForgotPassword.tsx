import { useAuthForm } from '@/hooks/useAuthForm';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import { InputField } from '@/components/molecules';

import { getFormErrors, validateEmail } from '@/services/auth/formErrors';
import { useForgotPassword } from '@/services/auth/useAuth';
import { AppAlert } from '@/services/feedback/appAlert';

import { RecoveryScreen } from './RecoveryScreen';

const ForgotPassword = ({
  navigation,
}: RootScreenProps<Paths.ForgotPassword>) => {
  const backToLogin = () => {
    navigation.reset({ index: 0, routes: [{ name: Paths.Login }] });
  };
  const { errors, field, setErrors, values } = useAuthForm();
  const { email } = values;
  const forgotPasswordMutation = useForgotPassword();
  const isLoading = forgotPasswordMutation.isPending;

  const handleSendLink = async () => {
    if (isLoading) return;
    const trimmedEmail = email.trim().toLowerCase();
    const emailError = validateEmail(trimmedEmail);
    setErrors({ email: emailError });
    if (emailError) return;

    try {
      await forgotPasswordMutation.mutateAsync(trimmedEmail);
      AppAlert.success(
        'Đã gửi liên kết',
        `Liên kết đặt lại mật khẩu đã được gửi đến email ${trimmedEmail}.\n\nVui lòng kiểm tra hộp thư và nhấn vào liên kết để chuyển về màn hình đổi mật khẩu!`,
        [
          {
            onPress: backToLogin,
            text: 'Về trang đăng nhập',
          },
          {
            style: 'cancel',
            text: 'Ở lại',
          },
        ],
      );
    } catch (error) {
      setErrors(
        await getFormErrors(
          error,
          'Không thể gửi liên kết đổi mật khẩu. Vui lòng thử lại.',
        ),
      );
    }
  };

  return (
    <RecoveryScreen
      description="Đừng lo lắng! Vui lòng nhập địa chỉ email liên kết với tài khoản của bạn để nhận liên kết đổi mật khẩu."
      error={errors.form}
      loading={isLoading}
      onLogin={backToLogin}
      onSubmit={handleSendLink}
      submitTitle="Gửi liên kết đổi mật khẩu"
      title="Quên mật khẩu?"
    >
      <InputField
        {...field('email')}
        autoCapitalize="none"
        iconType="mail"
        keyboardType="email-address"
        placeholder="Email của bạn"
      />
    </RecoveryScreen>
  );
};
export default ForgotPassword;
