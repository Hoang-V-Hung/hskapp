import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import { Modal, Text } from 'react-native';
import { createMMKV } from 'react-native-mmkv';

import { ThemeProvider } from '@/theme';

import { PinyinHint } from '@/screens/Education/components/PinyinHint';

import { authStorage, saveUser } from '@/services/storage';

import { ProfileContent } from './Profile';

const mockSaveLevel = jest.fn();
const mockDelete = jest.fn<undefined, [{ photo: null }, unknown]>();
const mockSavePhoto = jest.fn();
const mockLogout = jest.fn();
const mockPick = jest.fn<Promise<{ uri: string }>, []>();
const mockUpload = jest.fn<Promise<{ id: string }>, []>();
const mockRelease = jest.fn();
const mockUser = {
  currentHskLevel: 1,
  email: 'hung@example.com',
  fullName: 'Hùng',
  id: 42,
  photo: { path: 'avatar.png' },
};

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  useScrollToTop: jest.fn(),
}));
jest.mock('@/services/files/api', () => ({
  filesApi: {
    pickAvatar: () => mockPick(),
    releaseAvatar: (uri: string) => {
      mockRelease(uri);
    },
    uploadAvatar: () => mockUpload(),
  },
}));
jest.mock('@/services/media', () => ({
  resolveMediaUrl: (value: string) => value,
}));
jest.mock('@/services/auth/useAuth', () => ({
  useChangePassword: () => ({ isPending: false }),
  useLogout: () => ({ isPending: false, mutate: mockLogout }),
  useProfile: () => ({ data: mockUser }),
  useUpdateProfile: () => ({
    isPending: false,
    mutate: mockDelete,
    mutateAsync: mockSavePhoto,
  }),
  useUpdateStudyGoals: () => ({ isPending: false, mutate: mockSaveLevel }),
}));

function showSettings() {
  render(
    <ThemeProvider storage={createMMKV()}>
      <ProfileContent />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  authStorage.clearAll();
  saveUser(mockUser);
});

test('shows the account header, masks the email and opens the password dialog', () => {
  showSettings();
  expect(
    screen.getByRole('header', { name: 'Tài khoản người dùng' }),
  ).toBeTruthy();
  expect(
    screen.getAllByText(/Tài khoản\s+người dùng/, {
      includeHiddenElements: true,
    }),
  ).toHaveLength(1);
  expect(screen.getByText('Hùng')).toBeTruthy();
  expect(screen.getByText('h***@example.com')).toBeTruthy();
  expect(screen.queryByText(mockUser.email)).toBeNull();
  fireEvent.press(screen.getByRole('button', { name: 'Đổi mật khẩu' }));
  expect(screen.getByLabelText('Mật khẩu hiện tại')).toBeTruthy();
  fireEvent.press(screen.getByText('Hủy'));
});

test('logs out only after explicit confirmation', () => {
  showSettings();
  fireEvent.press(screen.getByRole('button', { name: 'Đăng xuất' }));
  const dialog = within(screen.getByTestId('app-alert-dialog'));
  expect(dialog.getByText('Đăng xuất khỏi tài khoản?')).toBeTruthy();
  expect(mockLogout).not.toHaveBeenCalled();
  fireEvent.press(dialog.getByRole('button', { name: 'Đăng xuất' }));
  expect(screen.queryByTestId('app-alert-dialog')).toBeNull();
  expect(mockLogout).toHaveBeenCalledTimes(1);
});

test('keeps the session on cancel, backdrop press and Android back', () => {
  showSettings();
  const open = () => {
    fireEvent.press(screen.getByRole('button', { name: 'Đăng xuất' }));
  };
  open();
  fireEvent.press(screen.getByRole('button', { name: 'Hủy' }));
  expect(screen.queryByTestId('app-alert-dialog')).toBeNull();
  open();
  fireEvent.press(
    screen.getByTestId('app-alert-backdrop', { includeHiddenElements: true }),
  );
  expect(screen.queryByTestId('app-alert-dialog')).toBeNull();
  open();
  fireEvent(screen.UNSAFE_getByType(Modal), 'requestClose');
  expect(screen.queryByTestId('app-alert-dialog')).toBeNull();
  expect(mockLogout).not.toHaveBeenCalled();
});

test('keeps the current HSK level until the new level is confirmed', () => {
  showSettings();
  const open = () => {
    fireEvent.press(screen.getByLabelText('Chọn trình độ, HSK 1'));
  };
  open();
  expect(screen.getAllByRole('radio')).toHaveLength(6);
  expect(
    screen.getByRole('radio', { checked: true, name: 'HSK 1' }),
  ).toBeTruthy();
  fireEvent.press(screen.getByRole('radio', { name: 'HSK 1' }));
  expect(screen.queryByText('Xác nhận')).toBeNull();
  open();
  fireEvent.press(screen.getByLabelText('Đóng'));
  open();
  fireEvent.press(screen.getByRole('radio', { name: 'HSK 3' }));
  expect(screen.getByText(/sang HSK 3/)).toBeTruthy();
  fireEvent.press(screen.getByText('Hủy'));
  expect(mockSaveLevel).not.toHaveBeenCalled();
  open();
  fireEvent.press(screen.getByRole('radio', { name: 'HSK 4' }));
  fireEvent.press(screen.getByText('Xác nhận'));
  expect(mockSaveLevel).toHaveBeenCalledTimes(1);
  expect(mockSaveLevel).toHaveBeenCalledWith(
    { currentHskLevel: 4 },
    expect.any(Object),
  );
});
test('uploads the chosen photo, releases the temporary file and sends an explicit deletion', async () => {
  mockPick.mockResolvedValue({ uri: 'file://picked.png' });
  mockUpload.mockResolvedValue({ id: 'newPhoto' });
  showSettings();
  fireEvent.press(screen.getByLabelText('Đổi ảnh đại diện'));
  await waitFor(() => {
    expect(mockRelease).toHaveBeenCalledWith('file://picked.png');
  });
  expect(mockSavePhoto).toHaveBeenCalledWith({ photo: { id: 'newPhoto' } });
  fireEvent.press(screen.getByLabelText('Xóa ảnh đại diện'));
  expect(mockDelete.mock.calls[0][0].photo).toBeNull();
});

test('remembers switches locally per account and allows a temporary pinyin hint', () => {
  showSettings();
  const privacy = 'Hiển thị hoạt động ẩn danh trên trang chủ';
  const pinyin = 'Hiện pinyin trong bài học';
  for (const name of [privacy, pinyin])
    fireEvent(screen.getByLabelText(name), 'valueChange', false);
  screen.unmount();
  showSettings();
  expect(screen.getAllByRole('switch', { checked: false })).toHaveLength(2);
  screen.unmount();
  const showWord = () => {
    render(
      <ThemeProvider storage={createMMKV()}>
        <PinyinHint>
          <Text>hǎo</Text>
        </PinyinHint>
      </ThemeProvider>,
    );
  };
  showWord();
  expect(screen.queryByText('hǎo')).toBeNull();
  fireEvent.press(screen.getByText('Hiện pinyin'));
  expect(screen.getByText('hǎo')).toBeTruthy();
  screen.unmount();
  showWord();
  expect(screen.getByText('Hiện pinyin')).toBeTruthy();
  screen.unmount();
  saveUser({ id: 1 });
  showWord();
  expect(screen.getByText('hǎo')).toBeTruthy();
});
