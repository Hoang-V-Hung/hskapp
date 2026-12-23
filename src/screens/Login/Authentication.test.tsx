import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { createMMKV } from 'react-native-mmkv';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { getInitialRoute, Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { ThemeProvider } from '@/theme';

import {
  authStorage,
  clearAuthSession,
  saveAuthSession,
  setCompletedSurvey,
} from '@/services/storage';

import ForgotPassword from '../ForgotPassword/ForgotPassword';
import ResetPassword from '../ForgotPassword/ResetPassword';
import Register from '../Register/Register';
import Login from './Login';

const mockForgot = jest.fn();
const mockReset = jest.fn();
jest.mock('@/navigation/useReducedMotion', () => ({
  useReducedMotion: () => true,
}));
jest.mock('@/services/auth/useAuth', () => ({
  useForgotPassword: () => ({ isPending: false, mutateAsync: mockForgot }),
  useResetPassword: () => ({ isPending: false, mutateAsync: mockReset }),
}));
jest.mock('@/services/feedback/appAlert', () => ({
  AppAlert: { error: jest.fn(), success: jest.fn() },
}));

const mockLogin = jest.fn();
const mockRegister = jest.fn();
const mockGoogle = jest.fn<Promise<null | string>, []>();
const navigation = { navigate: jest.fn(), reset: jest.fn() };
jest.mock('@/services/auth', () => ({
  useLogin: () => ({ isPending: false, mutateAsync: mockLogin }),
  useRegister: () => ({ isPending: false, mutate: mockRegister }),
}));
jest.mock('@/services/auth/google', () => ({
  cancelGoogleSignIn: jest.fn(),
  pendingApprovalMessage: jest.fn(),
  requestGoogleIdToken: () => mockGoogle(),
}));

function showAuth(login: boolean) {
  render(
    <SafeAreaProvider>
      <ThemeProvider storage={createMMKV()}>
        {login ? (
          <Login
            {...({ navigation } as unknown as RootScreenProps<Paths.Login>)}
          />
        ) : (
          <Register
            {...({ navigation } as unknown as RootScreenProps<Paths.Register>)}
          />
        )}
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  authStorage.clearAll();
  mockLogin.mockResolvedValue({ user: { id: 1 } });
  mockGoogle.mockResolvedValue('google-token');
});

test('opens login directly for a guest, an incomplete session or a signed-out user', () => {
  expect(getInitialRoute()).toBe(Paths.Login);
  saveAuthSession({ token: 'missing-profile' });
  expect(getInitialRoute()).toBe(Paths.Login);
  saveAuthSession({ token: 'active', user: { id: 1 } });
  clearAuthSession();
  expect(getInitialRoute()).toBe(Paths.Login);
});

test('resumes the signed-in account at its survey or home screen', () => {
  saveAuthSession({ token: 'active', user: { id: 1 } });
  expect(getInitialRoute()).toBe(Paths.Survey);
  setCompletedSurvey(1);
  expect(getInitialRoute()).toBe(Paths.MainTabs);
  saveAuthSession({ token: 'another-account', user: { id: 2 } });
  expect(getInitialRoute()).toBe(Paths.Survey);
});

test('login keeps validation, password visibility, and both navigation links', () => {
  showAuth(true);
  fireEvent.press(screen.getByText('Đăng nhập'));
  expect(screen.getByText('Vui lòng nhập email.')).toBeTruthy();
  expect(mockLogin).not.toHaveBeenCalled();
  fireEvent.press(screen.getByLabelText('Hiện mật khẩu'));
  expect(
    screen.getByPlaceholderText('Nhập mật khẩu').props.secureTextEntry,
  ).toBe(false);
  fireEvent.press(screen.getByLabelText('Ẩn mật khẩu'));
  expect(
    screen.getByPlaceholderText('Nhập mật khẩu').props.secureTextEntry,
  ).toBe(true);
  fireEvent.press(screen.getByText('Quên mật khẩu?'));
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.ForgotPassword);
  fireEvent.press(screen.getByText(/Chưa có tài khoản/));
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.Register);
});

test('email sign-in opens the survey for a new learner', async () => {
  showAuth(true);
  fireEvent.changeText(
    screen.getByPlaceholderText('Nhập email của bạn'),
    ' user@example.com ',
  );
  fireEvent.changeText(screen.getByPlaceholderText('Nhập mật khẩu'), 'secret');
  fireEvent.press(screen.getByText('Đăng nhập'));
  expect(mockLogin).toHaveBeenCalledWith({
    email: 'user@example.com',
    password: 'secret',
  });
  await waitFor(() => {
    expect(navigation.reset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: Paths.Survey }],
    });
  });
});

test('registration checks confirmation and reveals the two passwords independently', () => {
  showAuth(false);
  fireEvent.changeText(
    screen.getByPlaceholderText('Nhập tên người dùng'),
    'Mai',
  );
  fireEvent.changeText(
    screen.getByPlaceholderText('Nhập email của bạn'),
    'mai@example.com',
  );
  fireEvent.changeText(screen.getByPlaceholderText('Nhập mật khẩu'), 'secret');
  fireEvent.changeText(
    screen.getByPlaceholderText('Nhập lại mật khẩu'),
    'other',
  );
  fireEvent.press(screen.getByLabelText('Hiện mật khẩu xác nhận'));
  expect(
    screen.getByPlaceholderText('Nhập mật khẩu').props.secureTextEntry,
  ).toBe(true);
  expect(
    screen.getByPlaceholderText('Nhập lại mật khẩu').props.secureTextEntry,
  ).toBe(false);
  fireEvent.press(screen.getByText('Đăng ký'));
  expect(screen.getByText('Mật khẩu xác nhận không khớp.')).toBeTruthy();
  expect(mockRegister).not.toHaveBeenCalled();
  fireEvent.changeText(
    screen.getByPlaceholderText('Nhập lại mật khẩu'),
    'secret',
  );
  fireEvent.press(screen.getByText('Đăng ký'));
  expect(mockRegister).toHaveBeenCalledWith(
    { email: 'mai@example.com', password: 'secret', username: 'Mai' },
    expect.any(Object),
  );
  fireEvent.press(screen.getByText(/Đã có tài khoản/));
  expect(navigation.navigate).toHaveBeenCalledWith(Paths.Login);
});

test.each([true, false])(
  'Google uses the same sign-in flow (login screen: %s)',
  async (login) => {
    showAuth(login);
    fireEvent.press(screen.getByText('Tiếp tục với Google'));
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({ idToken: 'google-token' });
    });
    expect(mockRegister).not.toHaveBeenCalled();
  },
);

test('recovery clears the email error on edit and submits a normalized address', async () => {
  render(
    <SafeAreaProvider>
      <ThemeProvider storage={createMMKV()}>
        <ForgotPassword
          {...({
            navigation,
          } as unknown as RootScreenProps<Paths.ForgotPassword>)}
        />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  const submit = screen.getByText('Gửi liên kết đổi mật khẩu');
  fireEvent.press(submit);
  expect(screen.getByText('Vui lòng nhập email.')).toBeTruthy();
  expect(mockForgot).not.toHaveBeenCalled();
  fireEvent.changeText(
    screen.getByPlaceholderText('Email của bạn'),
    ' A@Example.com ',
  );
  expect(screen.queryByText('Vui lòng nhập email.')).toBeNull();
  fireEvent.press(submit);
  await waitFor(() => {
    expect(mockForgot).toHaveBeenCalledWith('a@example.com');
  });
});

test('reset validates confirmation and clears both fields when the reset link changes', async () => {
  const storage = createMMKV();
  const form = (hash: string) => (
    <SafeAreaProvider>
      <ThemeProvider storage={storage}>
        <ResetPassword
          {...({
            navigation,
            route: { params: { hash } },
          } as unknown as RootScreenProps<Paths.ResetPassword>)}
        />
      </ThemeProvider>
    </SafeAreaProvider>
  );
  const { rerender } = render(form('first'));
  const password = screen.getByPlaceholderText(
    'Mật khẩu mới (tối thiểu 6 ký tự)',
  );
  const confirm = screen.getByPlaceholderText('Xác nhận mật khẩu mới');
  fireEvent.changeText(password, 'abcdef');
  fireEvent.changeText(confirm, 'abcdefg');
  fireEvent.press(screen.getByText('Đổi mật khẩu'));
  expect(screen.getByText('Mật khẩu xác nhận không khớp.')).toBeTruthy();
  expect(mockReset).not.toHaveBeenCalled();
  rerender(form('second'));
  expect(password).toHaveDisplayValue('');
  expect(confirm).toHaveDisplayValue('');
  fireEvent.changeText(password, 'example1');
  fireEvent.changeText(confirm, 'example1');
  fireEvent.press(screen.getByText('Đổi mật khẩu'));
  await waitFor(() => {
    expect(mockReset).toHaveBeenCalledWith({
      hash: 'second',
      password: 'example1',
    });
  });
});
