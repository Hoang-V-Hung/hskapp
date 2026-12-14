import type { FormErrors } from '@/services/auth/formErrors';

import { useCallback, useState } from 'react';

const initialValues = {
  confirmPassword: '',
  email: '',
  oldPassword: '',
  password: '',
  username: '',
};

export function useAuthForm() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const reset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
  }, []);
  const field = (name: keyof typeof initialValues) => ({
    error: errors[name],
    onChangeText: (value: string) => {
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({
        ...current,
        [name]: undefined,
        ...(name === 'password' && { confirmPassword: undefined }),
        form: undefined,
      }));
    },
    value: values[name],
  });
  return { errors, field, reset, setErrors, values };
}
