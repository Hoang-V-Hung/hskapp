import { fireEvent, render, screen } from '@testing-library/react-native';
import { createMMKV } from 'react-native-mmkv';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { ThemeProvider } from '@/theme';

import { saveSurveyData, setCompletedSurvey } from '@/services/storage';

import Survey from './Survey';

const mockUpdate = jest.fn();
const navigation = { reset: jest.fn() };

jest.mock('@/services/storage', () => ({
  getSurveyData: () => undefined,
  getUser: () => ({ id: 1 }),
  isAuthenticated: () => true,
  saveSurveyData: jest.fn(),
  setCompletedSurvey: jest.fn(),
  setPendingSurvey: jest.fn(),
  subscribeAuthSession: jest.fn(),
}));
jest.mock('@/services/auth', () => ({
  useUpdateStudyGoals: () => ({ isPending: false, mutate: mockUpdate }),
}));
jest.mock('@/services/auth/api', () => ({ authApi: {} }));
jest.mock('react-native-date-picker', () => {
  const { Button } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return function TimePicker({
    onConfirm,
    open,
  }: {
    readonly onConfirm: (date: Date) => void;
    readonly open: boolean;
  }) {
    return open ? (
      <Button
        onPress={() => {
          onConfirm(new Date('2026-01-01T01:05:00'));
        }}
        title="Xác nhận"
      />
    ) : undefined;
  };
});

function showSurvey() {
  jest.clearAllMocks();
  render(
    <SafeAreaProvider>
      <ThemeProvider storage={createMMKV()}>
        <Survey
          {...({ navigation } as unknown as RootScreenProps<Paths.Survey>)}
        />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

test('going back preserves choices and finishing submits the current answers', () => {
  showSurvey();
  expect(screen.queryByRole('button', { name: 'Quay lại' })).toBeNull();
  fireEvent.press(screen.getByText('HSK 1'));
  expect(screen.getByLabelText('Bước 2 trên 3')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }));
  expect(
    screen.getByRole('button', { name: 'HSK 1', selected: true }),
  ).toBeTruthy();
  fireEvent.press(screen.getByText('HSK 2'));
  fireEvent.press(screen.getByText('HSK 3'));
  expect(screen.getByLabelText('Bước 3 trên 3')).toBeTruthy();
  fireEvent.press(screen.getByText('30 phút'));
  expect(mockUpdate).toHaveBeenCalledWith(
    { currentHskLevel: 2, dailyStudyTime: 30, targetHskLevel: 3 },
    expect.any(Object),
  );
});

test('custom time is converted to minutes', () => {
  showSurvey();
  fireEvent.press(screen.getByText('Người mới bắt đầu'));
  fireEvent.press(screen.getByText('HSK 2'));
  fireEvent.press(screen.getByText('Khác'));
  fireEvent.press(screen.getByText('Xác nhận'));
  expect(mockUpdate).toHaveBeenCalledWith(
    { currentHskLevel: 1, dailyStudyTime: 65, targetHskLevel: 2 },
    expect.any(Object),
  );
});

test('skip retains partial goals and moves to the main app', () => {
  showSurvey();
  fireEvent.press(screen.getByText('HSK 2'));
  fireEvent.press(screen.getByText('Bỏ qua'));
  expect(saveSurveyData).toHaveBeenCalledWith(1, {
    currentLevel: 'HSK 2',
    dailyTime: '',
    targetLevel: '',
  });
  expect(setCompletedSurvey).toHaveBeenCalledWith(1);
  expect(navigation.reset).toHaveBeenCalledWith({
    index: 0,
    routes: [{ name: Paths.MainTabs }],
  });
});
