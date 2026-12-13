import type { FormErrors } from '@/services/auth/formErrors';

import { useEffect, useRef, useState } from 'react';

import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';

import { useLogin } from '@/services/auth';
import { getFormErrors } from '@/services/auth/formErrors';
import {
  cancelGoogleSignIn,
  pendingApprovalMessage,
  requestGoogleIdToken,
} from '@/services/auth/google';
import { AppAlert } from '@/services/feedback/appAlert';
import { hasCompletedSurvey } from '@/services/storage';

export function useSignIn(
  navigation: Pick<RootScreenProps['navigation'], 'reset'>,
  setErrors: (errors: FormErrors) => void,
) {
  const loginMutation = useLogin();

  const [googleBusy, setGoogleBusy] = useState(false);
  const busy = useRef(false);
  const mounted = useRef(true);
  const isBusy = googleBusy || loginMutation.isPending;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (busy.current) cancelGoogleSignIn();
    };
  }, []);
  const isMounted = () => mounted.current;
  const reportError = async (error: unknown) => {
    const approval = await pendingApprovalMessage(error);
    if (!mounted.current) return;
    if (approval) {
      AppAlert.info('Tài khoản đang chờ duyệt', approval, [
        { text: 'Đã hiểu' },
      ]);
      return;
    }
    const message = await getFormErrors(
      error,
      'Đăng nhập không thành công. Vui lòng thử lại.',
    );
    if (isMounted()) setErrors(message);
  };
  const finishLogin = async (
    dto: { email: string; password: string } | { idToken: string },
  ) => {
    const { user } = await loginMutation.mutateAsync(dto);
    if (mounted.current)
      navigation.reset({
        index: 0,
        routes: [
          { name: hasCompletedSurvey(user.id) ? Paths.MainTabs : Paths.Survey },
        ],
      });
  };

  const signIn = async (credentials?: { email: string; password: string }) => {
    if (busy.current || isBusy) return;
    busy.current = true;
    setGoogleBusy(!credentials);
    setErrors({});
    try {
      if (credentials) {
        await finishLogin(credentials);
      } else {
        const idToken = await requestGoogleIdToken();
        if (idToken && mounted.current) await finishLogin({ idToken });
      }
    } catch (error) {
      await reportError(error);
    } finally {
      busy.current = false;
      if (mounted.current) setGoogleBusy(false);
    }
  };

  return {
    googleBusy,
    signIn,
    signingIn: loginMutation.isPending && !googleBusy,
    signInWithGoogle: () => {
      void signIn();
    },
  };
}
