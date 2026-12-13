import type { ComponentProps } from 'react';

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  FlatList,
  Platform,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { ThemeProvider } from '@/theme';

import { examsApi } from '@/services/exams/api';
import { formatExamPrice } from '@/services/exams/purchases';

import ExamPurchaseModal from './ExamPurchaseModal';
import { HskExamCard } from './HskExamCard';
import { HskExamListView } from './HskExamListView';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('@/components/atoms/IconButton', () => jest.fn());
jest.mock('@/components/atoms/PopupCloseIcon', () => jest.fn());
jest.mock('@/components/atoms/InputError', () => jest.fn());
jest.mock('./ExamPurchaseModal', () => jest.fn());
jest.mock('@/services/media', () => ({ resolveMediaUrl: jest.fn() }));
jest.mock('@/services/offline/store', () => ({
  accountScope: () => 'api|1',
  isOffline: () => false,
  readOffline: () => [],
}));
jest.mock('@/services/instance', () => ({ instance: {} }));
jest.mock('@/services/feedback/appAlert', () => ({
  AppAlert: { error: jest.fn() },
}));
jest.mock('@/services/exams/api', () => ({
  examsApi: { getExams: jest.fn() },
}));

const getExams = jest.mocked(examsApi.getExams);
const initialPlatform = Platform.OS;
const sample = {
  hskLevel: 1,
  id: 2,
  title: 'HSK 1 · Đề mẫu CTI · 40 câu',
  totalQuestions: 40,
};
const exam = {
  hskLevel: 1,
  id: 19,
  title: 'HSK 1 · Đề H11334 · 40 câu',
  totalQuestions: 40,
};

afterEach(() => {
  Platform.OS = initialPlatform;
});

test('separates free, purchased and locked exams and starts the selected exam with a valid duration', async () => {
  jest
    .mocked(useWindowDimensions)
    .mockReturnValue({ fontScale: 1, height: 844, scale: 3, width: 390 });
  const onSelectExam = jest.fn();
  const access = {
    canAttempt: true,
    currency: 'VND' as const,
    isFree: false,
    isPurchased: true,
    price: 2000,
  };
  getExams.mockResolvedValue({
    data: [
      {
        ...sample,
        access: { ...access, isFree: true, isPurchased: false, price: 0 },
      },
      { ...exam, access },
      {
        ...exam,
        access: { ...access, canAttempt: false, isPurchased: false },
        id: 30,
        title: 'Đề bổ sung',
      },
    ],
    limit: 10,
    page: 1,
    total: 3,
    totalPages: 1,
  });
  render(
    <ThemeProvider storage={createMMKV()}>
      <HskExamListView
        hskLevel={1}
        onBack={jest.fn()}
        onSelectExam={onSelectExam}
      />
    </ThemeProvider>,
  );
  expect(await screen.findByText('Đề thi đã mua')).toBeTruthy();
  expect(screen.getByText('Miễn phí')).toBeTruthy();
  expect(screen.getByText('Đã mua')).toBeTruthy();
  expect(screen.getByText('Đề thi khác')).toBeTruthy();
  expect(screen.getByText('Mua đề')).toBeTruthy();
  expect(screen.getAllByText(formatExamPrice(access.price))).toHaveLength(1);
  fireEvent.press(screen.getByRole('button', { name: /Đề H11334/ }));
  fireEvent.changeText(screen.getByDisplayValue('40'), '181');
  fireEvent.press(screen.getByText('Bắt đầu làm bài'));
  expect(onSelectExam).not.toHaveBeenCalled();
  const minutes = 35;
  fireEvent.changeText(screen.getByDisplayValue('181'), String(minutes));
  fireEvent.press(screen.getByText('Bắt đầu làm bài'));
  expect(onSelectExam).toHaveBeenCalledWith('19', minutes);
});

test.each([
  { fontScale: 1, width: 320 },
  { fontScale: 1, width: 375 },
  { fontScale: 1.6, width: 320 },
])(
  'keeps a long price together and replaces it for a pending order at $width dp, scale $fontScale',
  ({ width, fontScale }) => {
    jest
      .mocked(useWindowDimensions)
      .mockReturnValue({ fontScale, height: 820, scale: 2, width });
    const price = 1_200_000;
    const formatted = formatExamPrice(price);
    const item = {
      access: {
        canAttempt: false,
        currency: 'VND' as const,
        isFree: false,
        isPurchased: false,
        price,
      },
      id: '19',
      level: 1,
      listeningCount: 20,
      name: exam.title,
      readingCount: 20,
      timeLimit: 40,
      totalQuestions: 40,
    };
    const storage = createMMKV();
    const card = (order?: 'pending') => (
      <ThemeProvider storage={storage}>
        <HskExamCard
          item={item}
          onPress={jest.fn()}
          order={order}
          ordinal={3}
        />
      </ThemeProvider>
    );
    const { rerender } = render(card());
    expect(screen.getByText(formatted)).toHaveProp('numberOfLines', 1);
    expect(screen.getByText(formatted)).toHaveProp(
      'adjustsFontSizeToFit',
      true,
    );
    expect(
      screen.getByRole('button', {
        name: [exam.title, formatted, 'Mua đề'].join(', '),
      }),
    ).toBeTruthy();
    rerender(card('pending'));
    expect(screen.queryByText(formatted)).toBeNull();
    expect(screen.getByText('Đơn đang chờ')).toBeTruthy();
    expect(screen.getByText('Kiểm tra')).toBeTruthy();
  },
);

test.each([
  {
    fontScale: 1,
    os: 'ios',
    sideInset: 0,
    width: 320,
  },
  {
    fontScale: 1,
    os: 'ios',
    sideInset: 0,
    width: 390,
  },
  {
    fontScale: 1.3,
    os: 'ios',
    sideInset: 0,
    width: 390,
  },
  {
    fontScale: 1,
    os: 'android',
    sideInset: 0,
    width: 360,
  },
  {
    fontScale: 1.6,
    os: 'ios',
    sideInset: 0,
    width: 320,
  },
  {
    fontScale: 1,
    os: 'ios',
    sideInset: 47,
    width: 844,
  },
] as const)(
  'features the sample above one column of numbered exams at $os $width dp with font scale $fontScale',
  async ({ fontScale, os, sideInset, width }) => {
    Platform.OS = os;
    jest
      .mocked(useWindowDimensions)
      .mockReturnValue({ fontScale, height: 844, scale: 2, width });
    jest.mocked(useSafeAreaInsets).mockReturnValue({
      bottom: 34,
      left: sideInset,
      right: sideInset,
      top: 44,
    });
    getExams.mockResolvedValue({
      data: [sample, exam],
      limit: 10,
      page: 1,
      total: 2,
      totalPages: 1,
    });
    render(
      <ThemeProvider storage={createMMKV()}>
        <HskExamListView hskLevel={1} onBack={jest.fn()} />
      </ThemeProvider>,
    );
    await screen.findByText('Đề mẫu');
    expect(screen.getByRole('button', { name: /Đề mẫu CTI/ })).toBeTruthy();
    expect(screen.queryByText('Miễn phí')).toBeNull();
    expect(screen.queryByText('Đã mua')).toBeNull();
    expect(screen.getByText('Đề thi 02').props.numberOfLines).toBe(2);
    expect(screen.getByText('02').props.numberOfLines).toBe(1);
    expect(screen.getAllByText('40 phút')).toHaveLength(2);
    expect(
      StyleSheet.flatten(
        screen.getByRole('button', { name: /Đề H11334/ }).props.style,
      ),
    ).toMatchObject({ borderWidth: 1, flexDirection: 'row' });
    expect(screen.UNSAFE_getByType(FlatList).props.numColumns ?? 1).toBe(1);
    expect(
      screen
        .UNSAFE_getAllByType(HskExamCard)
        .map(
          (card) => (card.props as ComponentProps<typeof HskExamCard>).featured,
        ),
    ).toEqual([true, false]);
    expect(screen.UNSAFE_getByType(SafeAreaView).props.edges).toContain('top');
  },
);

test('continues numbering in server display order on the next page', async () => {
  jest
    .mocked(useWindowDimensions)
    .mockReturnValue({ fontScale: 1, height: 844, scale: 3, width: 390 });
  jest
    .mocked(useSafeAreaInsets)
    .mockReturnValue({ bottom: 34, left: 0, right: 0, top: 47 });
  const pagination = { limit: 10, total: 3, totalPages: 2 };
  getExams.mockResolvedValueOnce({
    ...pagination,
    data: [sample, exam],
    page: 1,
  });
  getExams.mockResolvedValueOnce({
    ...pagination,
    data: [{ ...exam, id: 15, title: 'HSK 1 · Đề H11329 · 40 câu' }],
    page: 2,
  });
  render(
    <ThemeProvider storage={createMMKV()}>
      <HskExamListView hskLevel={1} onBack={jest.fn()} />
    </ThemeProvider>,
  );
  await screen.findByText('02');
  fireEvent(screen.UNSAFE_getByType(FlatList), 'endReached');
  expect(await screen.findByText('03')).toBeTruthy();
  expect(
    screen.UNSAFE_getAllByType(HskExamCard).map((card) => {
      const { item, ordinal } = card.props as ComponentProps<
        typeof HskExamCard
      >;
      return [item.id, ordinal];
    }),
  ).toEqual([
    ['2', 1],
    ['19', 2],
    ['15', 3],
  ]);
});

test('returning from checkout hides the modal while keeping its pending order attached to the list', async () => {
  jest
    .mocked(useWindowDimensions)
    .mockReturnValue({ fontScale: 1, height: 844, scale: 3, width: 390 });
  jest
    .mocked(useSafeAreaInsets)
    .mockReturnValue({ bottom: 34, left: 0, right: 0, top: 47 });
  getExams.mockResolvedValue({
    data: [
      {
        ...exam,
        access: {
          canAttempt: false,
          currency: 'VND',
          isFree: false,
          isPurchased: false,
          price: 2000,
        },
      },
    ],
    limit: 10,
    page: 1,
    total: 1,
    totalPages: 1,
  });
  render(
    <ThemeProvider storage={createMMKV()}>
      <HskExamListView hskLevel={1} onBack={jest.fn()} />
    </ThemeProvider>,
  );
  await screen.findByRole('button', { name: /Đề H11334/ });
  const card = screen.getByRole('button', { name: /Đề H11334/ });
  fireEvent.press(card);
  const purchase = () => screen.UNSAFE_getByType(ExamPurchaseModal);
  expect(purchase().props).toMatchObject({ examId: exam.id, visible: true });
  act(() => {
    (
      purchase().props as ComponentProps<typeof ExamPurchaseModal>
    ).onReturnToList();
  });
  expect(purchase().props).toMatchObject({ examId: exam.id, visible: false });
  fireEvent.press(card);
  expect(purchase().props).toMatchObject({ examId: exam.id, visible: true });
});
