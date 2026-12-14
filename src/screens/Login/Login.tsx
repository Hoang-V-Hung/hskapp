import type { FormErrors } from '@/services/auth/formErrors';

import { useAuthForm } from '@/hooks/useAuthForm';
import { useSignIn } from '@/hooks/useSignIn';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import { AuthFields } from '@/components/templates/AuthScreen/AuthFields';
import AuthScreen from '@/components/templates/AuthScreen/AuthScreen';

import { validateEmail } from '@/services/auth/formErrors';

function Login({ navigation }: RootScreenProps<Paths.Login>) {
  const { errors, field, setErrors, values } = useAuthForm();
  const { email, password } = values;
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
      <AuthFields
        busy={busy}
        field={field}
        mode="login"
        onSubmit={handleLogin}
      />
    </AuthScreen>
  );
}

export default Login;
