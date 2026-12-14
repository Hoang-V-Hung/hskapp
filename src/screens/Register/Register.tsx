import type { FormErrors } from '@/services/auth/formErrors';

import { useAuthForm } from '@/hooks/useAuthForm';
import { useSignIn } from '@/hooks/useSignIn';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import { AuthFields } from '@/components/templates/AuthScreen/AuthFields';
import AuthScreen from '@/components/templates/AuthScreen/AuthScreen';

import { useRegister } from '@/services/auth';
import {
  getFormErrors,
  validateEmail,
  validateNewPassword,
} from '@/services/auth/formErrors';
import { AppAlert } from '@/services/feedback/appAlert';

function Register({ navigation }: RootScreenProps<Paths.Register>) {
  const { errors, field, setErrors, values } = useAuthForm();
  const { confirmPassword, email, password, username } = values;
  const registerMutation = useRegister();

  const { googleBusy, signInWithGoogle } = useSignIn(navigation, setErrors);
  const busy = googleBusy || registerMutation.isPending;
  const handleRegister = () => {
    if (busy) return;
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    const nextErrors: FormErrors = {
      ...validateNewPassword(
        trimmedPassword,
        confirmPassword.trim(),
        'register',
      ),
      email: validateEmail(trimmedEmail),
      username: trimmedUsername ? undefined : 'Vui lòng nhập tên người dùng.',
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    registerMutation.mutate(
      {
        email: trimmedEmail,
        password: trimmedPassword,
        username: trimmedUsername,
      },
      {
        onError: (error) => {
          void getFormErrors(
            error,
            'Đăng ký không thành công. Vui lòng thử lại.',
          ).then(setErrors);
        },
        onSuccess: () => {
          AppAlert.success(
            'Đăng ký thành công',
            'Tài khoản đã được tạo thành công! Vui lòng chờ quản trị viên duyệt trước khi đăng nhập.',
            [
              {
                onPress: () => {
                  navigation.navigate(Paths.Login);
                },
                text: 'OK',
              },
            ],
          );
        },
      },
    );
  };

  return (
    <AuthScreen
      error={errors.form}
      googleBusy={googleBusy}
      mode="register"
      onGoogle={signInWithGoogle}
      onSubmit={handleRegister}
      onSwitch={() => {
        navigation.navigate(Paths.Login);
      }}
      submitting={registerMutation.isPending}
    >
      <AuthFields
        busy={busy}
        field={field}
        mode="register"
        onSubmit={handleRegister}
      />
    </AuthScreen>
  );
}

export default Register;
