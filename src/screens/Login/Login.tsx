import type { FormErrors } from '@/services/auth/formErrors';

import { useState } from 'react';

import { useSignIn } from '@/hooks/useSignIn';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import { InputField } from '@/components/molecules';
import AuthScreen from '@/components/templates/AuthScreen/AuthScreen';

import { validateEmail } from '@/services/auth/formErrors';

function Login({ navigation }: RootScreenProps<Paths.Login>) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const { googleBusy, signIn, signingIn, signInWithGoogle } = useSignIn(
    navigation,
    setErrors,
  );
  const busy = signingIn || googleBusy;

  const handleLogin = () => {
    if (busy) return;
    const trimmedEmail = email.trim();
    const nextErrors: FormErrors = {
      email: validateEmail(trimmedEmail),
      password: password ? undefined : 'Vui lòng nhập mật khẩu.',
    };
    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      return;
    }
    void signIn({ email: trimmedEmail, password });
  };

  return (
    <AuthScreen
      error={errors.form}
      googleBusy={googleBusy}
      mode="login"
      onForgotPassword={() => {
        navigation.navigate(Paths.ForgotPassword);
      }}
      onGoogle={signInWithGoogle}
      onSubmit={handleLogin}
      onSwitch={() => {
        navigation.navigate(Paths.Register);
      }}
      submitting={signingIn}
    >
      <InputField
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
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
        autoComplete="current-password"
        autoCorrect={false}
        editable={!busy}
        error={errors.password}
        iconType="lock"
        label="Mật khẩu"
        onChangeText={(value) => {
          setPassword(value);
          setErrors((current) => ({
            ...current,
            form: undefined,
            password: undefined,
          }));
        }}
        onSubmitEditing={handleLogin}
        placeholder="Nhập mật khẩu"
        returnKeyType="done"
        secureTextEntry
        value={password}
      />
    </AuthScreen>
  );
}

export default Login;
