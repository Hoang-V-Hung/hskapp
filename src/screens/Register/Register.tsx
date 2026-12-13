import type { FormErrors } from '@/services/auth/formErrors';

import { useState } from 'react';

import { useSignIn } from '@/hooks/useSignIn';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import { InputField } from '@/components/molecules';
import AuthScreen from '@/components/templates/AuthScreen/AuthScreen';

import { useRegister } from '@/services/auth';
import { getFormErrors, validateEmail } from '@/services/auth/formErrors';
import { AppAlert } from '@/services/feedback/appAlert';

function Register({ navigation }: RootScreenProps<Paths.Register>) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const registerMutation = useRegister();

  const { googleBusy, signInWithGoogle } = useSignIn(navigation, setErrors);
  const busy = googleBusy || registerMutation.isPending;
  const handleRegister = () => {
    if (busy) return;
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    const nextErrors: FormErrors = {
      confirmPassword: confirmPassword.trim()
        ? trimmedPassword === confirmPassword.trim()
          ? undefined
          : 'Mật khẩu xác nhận không khớp.'
        : 'Vui lòng xác nhận mật khẩu.',
      email: validateEmail(trimmedEmail),
      password: trimmedPassword
        ? trimmedPassword.length < 6
          ? 'Mật khẩu phải có ít nhất 6 ký tự.'
          : undefined
        : 'Vui lòng nhập mật khẩu.',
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
      <InputField
        autoCapitalize="none"
        autoComplete="username-new"
        autoCorrect={false}
        compact
        editable={!busy}
        error={errors.username}
        iconType="user"
        label="Tên người dùng"
        onChangeText={(value) => {
          setUsername(value);
          setErrors((current) => ({
            ...current,
            form: undefined,
            username: undefined,
          }));
        }}
        placeholder="Nhập tên người dùng"
        value={username}
      />
      <InputField
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        compact
        editable={!busy}
        error={errors.email}
        iconType="mail"
        keyboardType="email-address"
        label="Email"
        onChangeText={(value) => {
          setEmail(value);
          setErrors((current) => ({
            ...current,
            email: undefined,
            form: undefined,
          }));
        }}
        placeholder="Nhập email của bạn"
        value={email}
      />
      <InputField
        autoCapitalize="none"
        autoComplete="new-password"
        autoCorrect={false}
        compact
        editable={!busy}
        error={errors.password}
        iconType="lock"
        label="Mật khẩu"
        onChangeText={(value) => {
          setPassword(value);
          setErrors((current) => ({
            ...current,
            confirmPassword: undefined,
            form: undefined,
            password: undefined,
          }));
        }}
        placeholder="Nhập mật khẩu"
        secureTextEntry
        value={password}
      />
      <InputField
        autoCapitalize="none"
        autoComplete="new-password"
        autoCorrect={false}
        compact
        editable={!busy}
        error={errors.confirmPassword}
        iconType="lock"
        label="Xác nhận mật khẩu"
        onChangeText={(value) => {
          setConfirmPassword(value);
          setErrors((current) => ({
            ...current,
            confirmPassword: undefined,
            form: undefined,
          }));
        }}
        onSubmitEditing={handleRegister}
        passwordLabel="mật khẩu xác nhận"
        placeholder="Nhập lại mật khẩu"
        returnKeyType="done"
        secureTextEntry
        value={confirmPassword}
      />
    </AuthScreen>
  );
}

export default Register;
