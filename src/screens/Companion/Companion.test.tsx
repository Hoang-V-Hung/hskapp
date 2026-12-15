/* eslint-disable no-magic-numbers, unicorn/no-null -- The API returns numeric values and explicit nulls for unavailable products. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import { Animated, AppState, Image, Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';

import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useReducedMotion } from '@/navigation/useReducedMotion';
import { ThemeProvider } from '@/theme';

import { SpiritStoneIcon } from '@/components/atoms/SpiritStoneIcon';
import { StudyIcon } from '@/components/atoms/StudyIcon';

import { analyticsApi } from '@/services/analytics/api';
import { recordStudyInterval } from '@/services/analytics/recording';
import { useSyncStudyEvents } from '@/services/analytics/useAnalytics';
import {
  type Catalog,
  type Egg,
  formatLT,
  type Garden,
  type Pet,
  PetRequestError,
  petsApi,
  type Species,
  tiers,
} from '@/services/companions';
import { APP_STORAGE_KEYS, authStorage } from '@/services/storage';

import { shopScenes } from './artwork';
import Companion, { PetEntry } from './Companion';
import { FloatingCompanion } from './FloatingCompanion';
import { StarterEggReward } from './StarterEggReward';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
}));
jest.mock('@/navigation/useReducedMotion', () => ({
  useReducedMotion: jest.fn(() => true),
}));
jest.mock('@/services/analytics', () => ({
  useDashboardStats: () => ({ data: undefined }),
}));
jest.mock('@/services/media', () => ({
  resolveMediaUrl: (path: string) => path,
}));
jest.mock('@/services/storage', () => ({
  ...jest.requireActual<typeof import('@/services/storage')>(
    '@/services/storage',
  ),
  getUser: () => ({ id: 23 }),
  isAuthenticated: () => true,
}));
jest.mock('@/services/offline/useOffline', () => ({
  useIsOffline: () => false,
}));

const species: Species = {
  animations: {},
  code: 'bach-ho',
  description: '',
  image: '',
  name: 'Bạch Hổ',
  skill: 'exam',
};
const product = {
  animation: '/tiger-egg.webp',
  code: 'tiger',
  description: '',
  hours: 7,
  image: '/tiger.png',
  name: 'Hổ trắng',
  price: 83,
  species: species.code,
  tier: 'common',
} as const;
const catalog: Catalog = {
  dailyFood: 'lunch',
  eggs: [
    product,
    {
      ...product,
      code: 'silver',
      hours: 11,
      name: 'Hổ bạc',
      price: 120,
      tier: 'rare',
    },
    { ...product, code: 'gold', name: 'Hổ vàng', price: null, tier: 'shiny' },
  ],
  foods: [
    {
      code: 'lunch',
      description: '',
      exp: 23,
      image: '',
      name: 'Bữa trưa',
      price: 31,
    },
  ],
  prizes: {
    common: [],
    food: [{ code: 'lunch', enabled: true, quantity: 2, weight: 1 }],
    rare: [],
    shiny: [{ code: 'gold', enabled: true, quantity: 1, weight: 1 }],
  },
  rates: { common: 0, food: 7875, rare: 0, shiny: 2125 },
  rules: {
    bonusLimit: 10,
    discount: [10, 20, 30],
    discountDays: 3,
    discountLimit: 10,
    exam: [9, 7, 5],
    resource: [5, 10, 15],
    streak: [1, 2, 3],
  },
  skins: [],
  species: [species],
  spinPrice: 67,
  starterEgg: null,
  version: 12,
};

const pet: Pet = {
  active: true,
  animation: '',
  design: { ...product, product: product.code, species },
  exp: 5,
  id: 'tiger1',
  image: '/cub.png',
  level: 1,
  skill: {},
  skin: null,
  tier: 'baby',
};
function gardenData(status: Egg['status'], companions: Pet[]): Garden {
  return {
    balance: 42,
    canSwitch: true,
    catalogVersion: catalog.version,
    companions,
    eggs: [
      {
        design: { ...product, product: product.code, species },
        hatchAt: '2026-01-01T05:00:00Z',
        id: 'egg1',
        status,
      },
    ],
    food: { lunch: 6 },
    hasFedToday: false,
    hasMoreEggs: false,
    page: 1,
    pity: 14,
    serverNow:
      status === 'ready' ? '2026-01-01T05:00:00Z' : '2026-01-01T04:30:00Z',
    skins: [],
    streak: 8,
  };
}
async function openGarden(
  status: Egg['status'] = 'incubating',
  companions: Pet[] = [],
  page?: 'eggs' | 'feed',
  assets = catalog,
  garden = gardenData(status, companions),
  popTo = jest.fn(),
) {
  jest.spyOn(petsApi, 'catalog').mockResolvedValue(assets);
  jest.spyOn(petsApi, 'overview').mockResolvedValue(garden);
  const goBack = jest.fn();
  const props = {
    navigation: { goBack, popTo },
    route: { params: page ? { page } : undefined },
  } as unknown as RootScreenProps<Paths.Companion>;
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
      }
    >
      <ThemeProvider storage={createMMKV()}>
        <Companion {...props} />
      </ThemeProvider>
    </QueryClientProvider>,
  );
  await screen.findByText(formatLT(garden.balance));
  return goBack;
}

// React Native's test renderer can finish a native animation immediately.
function holdAnimations() {
  jest
    .spyOn(Animated, 'timing')
    .mockReturnValue({ reset: jest.fn(), start: jest.fn(), stop: jest.fn() });
}

afterEach(() => {
  jest.restoreAllMocks();
  jest.mocked(useReducedMotion).mockReturnValue(true);
});

it('keeps each existing species and tier on its own store banner', () => {
  const keys = ['bach-ho', 'chu-tuoc', 'cuu-vi-ho', 'thanh-long'].flatMap(
    (code) => tiers.map((tier) => code + '-' + tier),
  );
  expect(new Set(Object.keys(shopScenes))).toEqual(new Set(keys));
});

it('uses the server WebP on the stage and thumbnails across the three garden tabs', async () => {
  jest.mocked(useReducedMotion).mockReturnValue(false);
  await openGarden('stored', [{ ...pet, animation: '/cub.webp' }]);
  const count = (uri: string) =>
    screen
      .UNSAFE_getAllByType(Image)
      .filter(
        (node) =>
          (node.props.source as { uri?: string } | undefined)?.uri === uri,
      ).length;
  expect(count('/cub.webp')).toBe(2);
  expect(count('/cub.png')).toBe(0);
  fireEvent.press(screen.getByText('Kho trứng'));
  expect(count('/tiger-egg.webp')).toBe(1);
  fireEvent.press(screen.getByText('Cửa hàng'));
  expect(count('/tiger-egg.webp')).toBe(2);
  expect(count('/tiger.png')).toBe(0);
});

it('previews only the selected egg and exits the garden directly from the wallet', async () => {
  const goBack = await openGarden();
  fireEvent.press(screen.getByText('Cửa hàng'));
  expect(screen.getByText('Mua trứng · 83 LT')).toBeOnTheScreen();
  fireEvent.press(screen.getByText('Hiếm'));
  expect(screen.getByText('11 giờ')).toBeOnTheScreen();
  fireEvent.press(screen.getByText('Xem thử'));
  const preview = within(screen.getByTestId('skill-preview-dialog'));
  expect(preview.getByText('Bạch Hổ · Hiếm')).toBeOnTheScreen();
  expect(preview.getByText(/Vé hồi sau 7 ngày/)).toBeOnTheScreen();
  expect(preview.queryAllByRole('tab')).toHaveLength(0);
  expect(screen.queryByText('Tiến hóa')).toBeNull();
  fireEvent.press(preview.getByLabelText('Đóng chi tiết kỹ năng'));
  expect(goBack).not.toHaveBeenCalled();
  expect(screen.getByText('Mua trứng · 120 LT')).toBeOnTheScreen();
  fireEvent.press(screen.getByText('Thiếu 78 LT · Cách nhận'));
  expect(screen.getByText('Chuỗi học · 8 ngày')).toBeOnTheScreen();
  fireEvent.press(screen.getByLabelText('Quay lại'));
  expect(goBack).toHaveBeenCalledTimes(1);
});

it('uses the selected species, tier and WebP in the shop preview', async () => {
  jest.mocked(useReducedMotion).mockReturnValue(false);
  const fox: Species = {
    ...species,
    animations: { shiny: '/fox-shiny.webp' },
    code: 'fox',
    name: 'Cửu Vĩ Hồ',
    skill: 'discount',
  };
  const egg = {
    ...product,
    code: 'pink',
    name: 'Trứng hồ ly',
    species: fox.code,
    tier: 'shiny' as const,
  };
  await openGarden('stored', [], undefined, {
    ...catalog,
    eggs: [...catalog.eggs, egg],
    species: [species, fox],
  });
  fireEvent.press(screen.getByText('Cửa hàng'));
  fireEvent.press(screen.getByText('Lấp lánh'));
  expect(screen.getByText('Đến Gacha')).toBeOnTheScreen();
  fireEvent.press(screen.getByLabelText(egg.name));
  fireEvent.press(screen.getByText('Xem thử'));
  const preview = within(screen.getByTestId('skill-preview-dialog'));
  expect(preview.getByText('Cửu Vĩ Hồ · Lấp lánh')).toBeOnTheScreen();
  expect(preview.getByText(/Giảm 30%/)).toBeOnTheScreen();
  expect(preview.queryByText(/Bạch Hổ/)).toBeNull();
  expect(
    preview
      .UNSAFE_getAllByType(Image)
      .map((node) => node.props.source as unknown),
  ).toContainEqual({ uri: '/fox-shiny.webp' });
});

it.each(['Kho trứng', 'Cửa hàng', 'Thức ăn', 'Gacha'])(
  'leaves the garden in one press from %s',
  async (tab) => {
    const goBack = await openGarden();
    if (tab === 'Thức ăn' || tab === 'Gacha')
      fireEvent.press(screen.getByText('Cửa hàng'));
    fireEvent.press(screen.getByText(tab));
    fireEvent.press(screen.getByLabelText('Quay lại'));
    expect(goBack).toHaveBeenCalledTimes(1);
  },
);

it('uses the food inventory, price, and base rates without predicting the next spin', async () => {
  await openGarden();
  fireEvent.press(screen.getByText('Cửa hàng'));
  fireEvent.press(screen.getByText('Thức ăn'));
  expect(screen.getByText('+23 EXP · Có 6 phần')).toBeOnTheScreen();
  expect(screen.getByText('Mua · 31 LT')).toBeOnTheScreen();
  fireEvent.press(screen.getByText('Gacha'));
  expect(screen.getByText('Quay 1 lần · 67 LT')).toBeOnTheScreen();
  expect(screen.getByText('21,25%')).toBeOnTheScreen();
  expect(screen.getByText('78,75%')).toBeOnTheScreen();
});

function renderEntry(data: Garden) {
  const open = jest.fn();
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
      }
    >
      <ThemeProvider storage={createMMKV()}>
        <PetEntry data={data} open={open} />
      </ThemeProvider>
    </QueryClientProvider>,
  );
  return { open };
}

it.each([false, true])(
  'shows the actual LT icon on Home without a companion (has egg: %s)',
  (withEgg) => {
    const data = gardenData('stored', []);
    const catalogRequest = jest.spyOn(petsApi, 'catalog');
    const { open } = renderEntry(withEgg ? data : { ...data, eggs: [] });
    expect(screen.UNSAFE_getByType(SpiritStoneIcon)).toBeTruthy();
    expect(screen.getByText('42 LT')).toBeOnTheScreen();
    expect(catalogRequest).not.toHaveBeenCalled();
    fireEvent.press(
      screen.getByText(withEgg ? 'Có trứng chờ ấp' : 'Khám phá vườn linh thú'),
    );
    expect(open).toHaveBeenCalledTimes(1);
  },
);

it('keeps the active companion WebP on Home once a pet has hatched', () => {
  jest.mocked(useReducedMotion).mockReturnValue(false);
  renderEntry(gardenData('stored', [{ ...pet, animation: '/active.webp' }]));
  expect(screen.UNSAFE_queryByType(SpiritStoneIcon)).toBeNull();
  expect(screen.UNSAFE_getByType(Image)).toHaveProperty('props.source', {
    uri: '/active.webp',
  });
});

it('guides a new learner to practice using the configured starter species and hours', async () => {
  const popTo = jest.fn();
  const execute = jest.spyOn(petsApi, 'execute');
  await openGarden(
    'stored',
    [],
    undefined,
    {
      ...catalog,
      starterEgg: product.code,
    },
    { ...gardenData('stored', []), eggs: [] },
    popTo,
  );
  expect(screen.getByText('Cách nhận linh thú đầu tiên')).toBeOnTheScreen();
  expect(screen.getByText(/Học đủ 5 phút/)).toBeOnTheScreen();
  expect(screen.getByText(/Chọn trứng Bạch Hổ/)).toBeOnTheScreen();
  expect(screen.getByText(/Sau 7 giờ ấp/)).toBeOnTheScreen();
  expect(screen.queryByLabelText('Chạm vào trứng')).toBeNull();
  expect(screen.queryByText('Trứng khởi đầu')).toBeNull();
  fireEvent.press(screen.getByText('Bắt đầu học'));
  expect(popTo).toHaveBeenCalledWith(Paths.MainTabs, {
    params: { targetView: 'skills', timestamp: expect.any(Number) as unknown },
    screen: Paths.Learn,
  });
  expect(execute).not.toHaveBeenCalled();
});

it('offers the shop without promising a gift when the starter is disabled', async () => {
  await openGarden('stored', [], undefined, catalog, {
    ...gardenData('stored', []),
    eggs: [],
  });
  expect(screen.queryByText(/Học đủ 5 phút/)).toBeNull();
  expect(screen.queryByLabelText('Chạm vào trứng')).toBeNull();
  fireEvent.press(screen.getByText('Khám phá cửa hàng'));
  expect(screen.getByText('Mua trứng · 83 LT')).toBeOnTheScreen();
});

it('shows just the empty glass incubator when the inventory has no eggs', async () => {
  await openGarden('stored', [], undefined, catalog, {
    ...gardenData('stored', []),
    eggs: [],
  });
  fireEvent.press(screen.getByText('Kho trứng'));
  expect(screen.getByTestId('egg-incubator')).toBeOnTheScreen();
  expect(screen.getByText('Lồng ấp đang trống')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Chạm vào trứng')).toBeNull();
  expect(screen.queryByText('Ấp trứng')).toBeNull();
  expect(screen.getByText('Bạn chưa có trứng trong kho.')).toBeOnTheScreen();
});

it('keeps stored eggs outside the empty incubator until the server starts incubation', async () => {
  await openGarden('stored');
  fireEvent.press(screen.getByText('Mở kho trứng'));
  expect(screen.getByTestId('egg-incubator')).toBeOnTheScreen();
  expect(screen.getByText('Lồng ấp đang trống')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Chạm vào trứng')).toBeNull();
  expect(screen.getByText('Ấp trứng')).toBeEnabled();
});

it('shows an incubating egg without offering to hatch', async () => {
  await openGarden();
  expect(screen.getByText('Trứng đang được ấp')).toBeOnTheScreen();
  fireEvent.press(screen.getByText('Mở kho trứng'));
  expect(screen.getByTestId('egg-incubator')).toBeOnTheScreen();
  expect(screen.getByLabelText('Chạm vào trứng')).toBeOnTheScreen();
  expect(screen.queryByText('Lồng ấp đang trống')).toBeNull();
  expect(screen.getByText('Đang ấp')).toBeOnTheScreen();
  expect(screen.getByLabelText('Tiến độ ấp trứng')).toBeOnTheScreen();
  expect(screen.queryByText('Mở trứng')).toBeNull();
});

it('allows hatching only when the backend sends ready', async () => {
  await openGarden('ready');
  fireEvent.press(screen.getByText('Mở kho trứng'));
  expect(screen.getByTestId('egg-incubator')).toBeOnTheScreen();
  expect(screen.getByText('Sẵn sàng nở')).toBeOnTheScreen();
  expect(screen.getByText('Mở trứng')).toBeOnTheScreen();
});

it('shows only the three adult forms when opening a skill card without a subtitle or arrow', async () => {
  jest.mocked(useReducedMotion).mockReturnValue(false);
  const execute = jest.spyOn(petsApi, 'execute');
  const animations = {
    common: '/adult.webp',
    rare: '/rare.webp',
    shiny: '/shiny.webp',
  };
  await openGarden('stored', [pet], undefined, {
    ...catalog,
    rules: { ...catalog.rules, exam: [17, 12, 6] },
    species: [{ ...species, animations }],
  });
  const card = screen.getByLabelText('Xem kỹ năng Bạch Hổ');
  expect(within(card).getByText('Bạch Hổ')).toBeOnTheScreen();
  expect(within(card).UNSAFE_queryByType(StudyIcon)).toBeNull();
  expect(screen.queryByText('Vé Bạch Hổ')).toBeNull();
  fireEvent.press(card);
  const preview = within(screen.getByTestId('skill-preview-dialog'));
  expect(preview.getByText('Bạch Hổ trưởng thành')).toBeOnTheScreen();
  expect(preview.queryByText('Sơ sinh')).toBeNull();
  expect(preview.getAllByRole('tab')).toHaveLength(3);
  for (const [tier, name, days] of [
    ['common', 'Thường', 17],
    ['rare', 'Hiếm', 12],
    ['shiny', 'Lấp lánh', 6],
  ] as const) {
    fireEvent.press(preview.getByText(name));
    expect(
      preview.getByText(new RegExp(`Vé hồi sau ${days} ngày`)),
    ).toBeOnTheScreen();
    expect(
      preview
        .UNSAFE_getAllByType(Image)
        .map((node) => node.props.source as unknown),
    ).toContainEqual({ uri: animations[tier] });
  }
  fireEvent.press(screen.getByLabelText('Đóng chi tiết kỹ năng'));
  expect(screen.queryByTestId('skill-preview-dialog')).toBeNull();
  expect(screen.getByText('Đang đồng hành')).toBeOnTheScreen();
  expect(execute).not.toHaveBeenCalled();
});

it.each([
  ['resource', 'Thêm 15% Linh Thạch'],
  ['discount', 'Giảm 30%'],
  ['streak', 'Bảo vệ chuỗi học tối đa 3 lượt'],
] as const)(
  'shows %s benefits before the first hatch',
  async (skill, message) => {
    await openGarden('stored', [], undefined, {
      ...catalog,
      species: [{ ...species, skill }],
    });
    fireEvent.press(screen.getByLabelText('Xem kỹ năng Bạch Hổ'));
    fireEvent.press(screen.getByText('Lấp lánh'));
    expect(screen.getByText(new RegExp(message))).toBeOnTheScreen();
    fireEvent.press(
      screen.getByTestId('skill-preview-backdrop', {
        includeHiddenElements: true,
      }),
    );
    expect(screen.queryByTestId('skill-preview-dialog')).toBeNull();
  },
);

it('opens the meal picker directly without using a serving', async () => {
  const execute = jest.spyOn(petsApi, 'execute');
  await openGarden('stored', [pet], 'feed');
  expect(screen.getByLabelText('Cho ăn Bữa trưa')).toBeOnTheScreen();
  expect(execute).not.toHaveBeenCalled();
});

it.each(['stored', 'incubating'] as const)(
  'only plays the touch animation on a %s egg',
  async (status) => {
    const execute = jest.spyOn(petsApi, 'execute');
    await openGarden(status);
    fireEvent.press(screen.getByLabelText('Chạm vào trứng'));
    expect(screen.getByText('✦')).toBeOnTheScreen();
    expect(execute).not.toHaveBeenCalled();
    expect(screen.queryByTestId('effect-hatch')).toBeNull();
  },
);

it('hatches a ready egg directly from the companion stage once and waits for the server', async () => {
  holdAnimations();
  jest.mocked(useReducedMotion).mockReturnValue(false);
  const execute = jest
    .spyOn(petsApi, 'execute')
    .mockResolvedValue({ balance: 42, catalogVersion: 12, companion: pet });
  const goBack = await openGarden('ready');
  expect(screen.getByText('Chạm để trứng nở')).toBeOnTheScreen();
  const target = screen.getByLabelText('Chạm vào trứng');
  fireEvent.press(target);
  fireEvent.press(target);
  expect(execute).toHaveBeenCalledTimes(1);
  expect(execute).toHaveBeenCalledWith(
    { id: 'egg1', type: 'hatch' },
    expect.any(String),
  );
  expect(screen.queryByTestId('app-alert-button-1')).toBeNull();
  expect(screen.queryByTestId('effect-hatch')).toBeNull();
  expect(await screen.findByText('Chào mừng Bạch Hổ!')).toBeOnTheScreen();
  expect(screen.getByTestId('effect-hatch')).toBeOnTheScreen();
  fireEvent.press(screen.getByLabelText('Quay lại'));
  expect(goBack).toHaveBeenCalledTimes(1);
});

it('also lets an existing companion owner hatch a ready egg from the collection', async () => {
  const execute = jest.spyOn(petsApi, 'execute').mockResolvedValue({
    balance: 42,
    catalogVersion: 12,
    companion: { ...pet, active: false, id: 'newborn' },
  });
  await openGarden('ready', [pet]);
  expect(screen.getByText('Đang đồng hành')).toBeOnTheScreen();
  fireEvent.press(screen.getByLabelText('Mở trứng Bạch Hổ'));
  expect(await screen.findByText('Chào mừng Bạch Hổ!')).toBeOnTheScreen();
  expect(execute).toHaveBeenCalledWith(
    { id: 'egg1', type: 'hatch' },
    expect.any(String),
  );
});

it('reuses the same request on an uncertain direct hatch', async () => {
  const execute = jest
    .spyOn(petsApi, 'execute')
    .mockRejectedValueOnce(new PetRequestError('Kiểm tra lại', true))
    .mockResolvedValue({ balance: 42, catalogVersion: 12, companion: pet });
  await openGarden('ready');
  fireEvent.press(screen.getByLabelText('Chạm vào trứng'));
  expect(await screen.findByText('Kiểm tra giao dịch')).toBeOnTheScreen();
  expect(screen.queryByText('Chào mừng Bạch Hổ!')).toBeNull();
  fireEvent.press(screen.getByTestId('app-alert-button-1'));
  expect(await screen.findByText('Chào mừng Bạch Hổ!')).toBeOnTheScreen();
  expect(execute).toHaveBeenCalledTimes(2);
  expect(execute.mock.calls[1]).toEqual(execute.mock.calls[0]);
});

it('reveals the companion only after the server confirms hatching', async () => {
  holdAnimations();
  jest.mocked(useReducedMotion).mockReturnValue(false);
  const execute = jest
    .spyOn(petsApi, 'execute')
    .mockResolvedValue({ balance: 42, catalogVersion: 12, companion: pet });
  await openGarden('ready');
  fireEvent.press(screen.getByText('Mở kho trứng'));
  fireEvent.press(screen.getByText('Mở trứng'));
  expect(execute).not.toHaveBeenCalled();
  expect(screen.queryByTestId('effect-hatch')).toBeNull();
  fireEvent.press(screen.getByTestId('app-alert-button-1'));
  expect(await screen.findByText('Chào mừng Bạch Hổ!')).toBeOnTheScreen();
  expect(screen.getByTestId('effect-hatch')).toBeOnTheScreen();
  expect(execute).toHaveBeenCalledTimes(1);
  expect(execute).toHaveBeenCalledWith(
    { id: 'egg1', type: 'hatch' },
    expect.any(String),
  );
});

it('uses the chosen meal and the returned EXP and form for a feeding animation', async () => {
  holdAnimations();
  jest.mocked(useReducedMotion).mockReturnValue(false);
  const execute = jest.spyOn(petsApi, 'execute').mockResolvedValue({
    balance: 42,
    catalogVersion: 12,
    companion: { ...pet, exp: 69, level: 3, tier: 'common' },
    left: 4,
  });
  await openGarden('stored', [pet]);
  const target = screen.getByLabelText('Vuốt ve linh thú');
  fireEvent.press(target);
  fireEvent(target, 'pressIn', {
    nativeEvent: { locationX: 30, locationY: 20 },
  });
  expect(screen.getByTestId('garden-scroll')).toHaveProp(
    'scrollEnabled',
    false,
  );
  fireEvent(target, 'touchMove', {
    nativeEvent: { locationX: 92, locationY: 25, pageX: 92, pageY: 25 },
  });
  fireEvent(target, 'pressOut');
  expect(screen.getByTestId('garden-scroll')).toHaveProp('scrollEnabled', true);
  fireEvent(target, 'pressIn', {
    nativeEvent: { locationX: 68, locationY: 32 },
  });
  fireEvent(target, 'touchCancel');
  expect(screen.getByTestId('garden-scroll')).toHaveProp('scrollEnabled', true);
  expect(screen.queryByText('♥')).toBeNull();
  expect(execute).not.toHaveBeenCalled();
  fireEvent.press(screen.getByText('Cho ăn'));
  fireEvent.press(screen.getByLabelText('Cho ăn Bữa trưa'));
  expect(
    screen.getByText(/Dùng 1 phần bữa trưa trong 6 phần đang có/),
  ).toBeOnTheScreen();
  expect(screen.queryByLabelText('Tăng số lượng')).toBeNull();
  fireEvent.press(screen.getByTestId('app-alert-button-1'));
  expect(await screen.findByText('Bạch Hổ · Cấp 3 · 69 EXP')).toBeOnTheScreen();
  expect(screen.getByText('Còn 4 phần bữa trưa trong kho.')).toBeOnTheScreen();
  expect(screen.getByTestId('feeding-bowl')).toBeOnTheScreen();
  expect(execute).toHaveBeenCalledWith(
    { code: 'lunch', id: pet.id, type: 'feed' },
    expect.any(String),
  );
});

it.each([true, false])(
  'respects reduced motion (%s) for a successful purchase',
  async (reduced) => {
    holdAnimations();
    jest.mocked(useReducedMotion).mockReturnValue(reduced);
    jest.spyOn(petsApi, 'execute').mockResolvedValue({
      balance: 16,
      catalogVersion: 12,
      code: 'lunch',
      kind: 'food',
      paid: 26,
      quantity: 1,
    });
    await openGarden();
    fireEvent.press(screen.getByText('Cửa hàng'));
    fireEvent.press(screen.getByText('Thức ăn'));
    fireEvent.press(screen.getByText('Mua · 31 LT'));
    fireEvent.press(screen.getByTestId('app-alert-button-1'));
    expect(await screen.findByText('Đã trả 26 LT')).toBeOnTheScreen();
    expect(screen.getByText('16 LT')).toBeOnTheScreen();
    expect(!!screen.queryByTestId('effect-buy')).toBe(!reduced);
  },
);

it('does not celebrate a rejected purchase', async () => {
  holdAnimations();
  jest.mocked(useReducedMotion).mockReturnValue(false);
  jest
    .spyOn(petsApi, 'execute')
    .mockRejectedValue(new Error('Giao dịch bị từ chối'));
  await openGarden();
  fireEvent.press(screen.getByText('Cửa hàng'));
  fireEvent.press(screen.getByText('Thức ăn'));
  fireEvent.press(screen.getByText('Mua · 31 LT'));
  fireEvent.press(screen.getByTestId('app-alert-button-1'));
  expect(await screen.findByText('Giao dịch bị từ chối')).toBeOnTheScreen();
  expect(screen.queryByTestId('effect-buy')).toBeNull();
});

describe('shop quantities', () => {
  const meal = {
    balance: 69,
    catalogVersion: catalog.version,
    code: 'lunch',
    kind: 'food',
    paid: 31,
  } as const;
  async function chooseMeal(balance = 100, active?: Pet) {
    await openGarden('stored', [], 'feed', catalog, {
      ...gardenData('stored', active ? [active] : []),
      balance,
    });
    fireEvent.press(screen.getByLabelText('Mua Bữa trưa 31 LT'));
  }

  it('clamps slide, step and accessibility actions to the available balance, and resets on cancel', async () => {
    const execute = jest.spyOn(petsApi, 'execute');
    await chooseMeal();
    const slider = screen.getByLabelText('Số lượng mua');
    expect(slider).toHaveAccessibilityValue({ max: 3, min: 1, now: 1 });
    expect(screen.getByLabelText('Giảm số lượng')).toBeDisabled();
    fireEvent(slider, 'layout', { nativeEvent: { layout: { width: 222 } } });
    fireEvent(slider, 'responderGrant', { nativeEvent: { locationX: 111 } });
    expect(screen.getByText('2 phần')).toBeOnTheScreen();
    expect(screen.getByText('62 LT')).toBeOnTheScreen();
    fireEvent(slider, 'responderMove', { nativeEvent: { locationX: 333 } });
    expect(screen.getByLabelText('Tăng số lượng')).toBeDisabled();
    expect(screen.getByText('93 LT')).toBeOnTheScreen();
    fireEvent.press(screen.getByLabelText('Giảm số lượng'));
    expect(screen.getByText('2 phần')).toBeOnTheScreen();
    fireEvent(slider, 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    expect(screen.getByText('1 phần')).toBeOnTheScreen();
    fireEvent.press(screen.getByText('Tối đa 3'));
    fireEvent.press(screen.getByText('Hủy'));
    fireEvent.press(screen.getByText('Mua · 31 LT'));
    expect(screen.getByText('1 phần')).toBeOnTheScreen();
    expect(execute).not.toHaveBeenCalled();
  });

  it('buys the exact egg one at a time with distinct IDs and shows one receipt', async () => {
    const stock = gardenData('stored', []);
    const execute = jest.spyOn(petsApi, 'execute').mockResolvedValue({
      balance: 4,
      catalogVersion: catalog.version,
      code: product.code,
      egg: stock.eggs[0],
      kind: 'egg',
      paid: 83,
    });
    await openGarden('stored', [], undefined, catalog, {
      ...stock,
      balance: 170,
    });
    fireEvent.press(screen.getByText('Cửa hàng'));
    fireEvent.press(screen.getByText('Mua trứng · 83 LT'));
    fireEvent.press(screen.getByLabelText('Tăng số lượng'));
    expect(screen.getByText('2 trứng')).toBeOnTheScreen();
    expect(screen.getByText('166 LT')).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId('app-alert-button-1'));
    await screen.findByText('2 trứng đã vào kho');
    expect(screen.getByText('Đã trả 166 LT')).toBeOnTheScreen();
    expect(execute).toHaveBeenCalledTimes(2);
    expect(execute.mock.calls[0][0]).toEqual({
      code: product.code,
      kind: 'egg',
      type: 'buy',
    });
    expect(execute.mock.calls[1][0]).toEqual(execute.mock.calls[0][0]);
    expect(execute.mock.calls[1][1]).not.toBe(execute.mock.calls[0][1]);
    expect(petsApi.overview).toHaveBeenCalledTimes(2);
  });

  it('retries only the uncertain item and totals the amounts actually charged by the server', async () => {
    const execute = jest
      .spyOn(petsApi, 'execute')
      .mockResolvedValueOnce({ ...meal, balance: 74, discount: 5, paid: 26 })
      .mockRejectedValueOnce(new PetRequestError('Chưa rõ kết quả.', true))
      .mockResolvedValueOnce({ ...meal, balance: 43 })
      .mockResolvedValueOnce({ ...meal, balance: 12 });
    await chooseMeal(100, {
      ...pet,
      design: { ...pet.design, species: { ...species, skill: 'discount' } },
      tier: 'common',
    });
    expect(screen.getByText('Tạm tính')).toBeOnTheScreen();
    fireEvent.press(screen.getByText('Tối đa 3'));
    fireEvent.press(screen.getByText('Mua ngay'));
    await screen.findByText(/Đã mua 1\/3 · Đã trả 26 LT/);
    expect(execute).toHaveBeenCalledTimes(2);
    expect(screen.queryByLabelText('Số lượng mua')).toBeNull();
    fireEvent.press(screen.getByText('Thử lại'));
    await screen.findByText('Bữa trưa × 3');
    expect(screen.getByText('Đã trả 88 LT · Tiết kiệm 5 LT')).toBeOnTheScreen();
    expect(screen.getByText('12 LT')).toBeOnTheScreen();
    expect(execute).toHaveBeenCalledTimes(4);
    expect(execute.mock.calls[2]).toEqual(execute.mock.calls[1]);
    expect(new Set(execute.mock.calls.map(([, id]) => id)).size).toBe(3);
  });

  it('stops on rejection, reports the partial charge and synchronizes once', async () => {
    const execute = jest
      .spyOn(petsApi, 'execute')
      .mockResolvedValueOnce(meal)
      .mockRejectedValueOnce(new PetRequestError('Không đủ số dư.', false));
    await chooseMeal();
    fireEvent.press(screen.getByText('Tối đa 3'));
    fireEvent.press(screen.getByText('Mua ngay'));
    await screen.findByText('Đã mua 1/3 · Đã trả 31 LT. Không đủ số dư.');
    expect(execute).toHaveBeenCalledTimes(2);
    expect(petsApi.overview).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('effect-buy')).toBeNull();
  });

  it('stops the next charge when the server changes the catalog during an order', async () => {
    const execute = jest.spyOn(petsApi, 'execute').mockResolvedValue({
      ...meal,
      catalogVersion: catalog.version + 1,
    });
    await chooseMeal();
    fireEvent.press(screen.getByText('Tối đa 3'));
    fireEvent.press(screen.getByText('Mua ngay'));
    await screen.findByText(/Đã mua 1\/3 · Đã trả 31 LT. Cửa hàng đã cập nhật/);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('bounds free items and keeps feeding unavailable after the daily meal', async () => {
    const products = {
      ...catalog,
      foods: catalog.foods.map((food) => ({ ...food, price: 0 })),
    };
    await openGarden('stored', [], 'feed', products, {
      ...gardenData('stored', [pet]),
      hasFedToday: true,
    });
    expect(screen.getByLabelText('Cho ăn Bữa trưa')).toBeDisabled();
    fireEvent.press(screen.getByText('Mua · 0 LT'));
    fireEvent.press(screen.getByText('Tối đa 10'));
    expect(screen.getByText('10 phần')).toBeOnTheScreen();
    expect(screen.getByLabelText('Tăng số lượng')).toBeDisabled();
  });
});

describe('first study egg', () => {
  const key = APP_STORAGE_KEYS.BEFORE_STARTER_EGG + '.23';
  const earned = gardenData('stored', []);
  const before = { ...earned, eggs: [], streak: 0 };
  const assets = { ...catalog, starterEgg: product.code };

  afterEach(() => {
    authStorage.remove(key);
  });

  function watch(initial: Garden, products: Catalog = assets) {
    jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((event, handler) => {
        if (event === 'change') handler('active');
        return { remove: jest.fn() };
      });
    const overview = jest.spyOn(petsApi, 'overview').mockResolvedValue(initial);
    const fetchCatalog = jest
      .spyOn(petsApi, 'catalog')
      .mockResolvedValue(products);
    const client = new QueryClient({
      defaultOptions: { queries: { gcTime: Infinity } },
    });
    const open = jest.fn();
    const storage = createMMKV();
    function Lesson({ timed }: { readonly timed: boolean }) {
      useSyncStudyEvents(client);
      return (
        <QueryClientProvider client={client}>
          <ThemeProvider storage={storage}>
            <StarterEggReward deferred={timed} onOpen={open} />
          </ThemeProvider>
        </QueryClientProvider>
      );
    }
    const view = render(<Lesson timed={false} />);
    const timed = (value: boolean) => {
      view.rerender(<Lesson timed={value} />);
    };
    const refresh = async (next: Garden) => {
      overview.mockResolvedValue(next);
      await act(async () => {
        await client.invalidateQueries({ queryKey: ['pets'] });
      });
    };
    return { client, fetchCatalog, open, overview, refresh, timed };
  }

  it('reveals the actual starter WebP after study sync, then dismisses once without leaving the lesson', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(false);
    const { open, overview, refresh } = watch(before);
    await waitFor(() => {
      expect(authStorage.getString(key)).toBe('');
    });
    overview.mockResolvedValue(earned);
    jest.spyOn(analyticsApi, 'pingSession').mockResolvedValue({
      durationInSeconds: 15,
      id: 1,
      module: 'practice_reading',
      studyDate: '2026-01-01',
    });
    recordStudyInterval(23, 'practice_reading', 0, 15_000);
    await screen.findByText('Bạn đã nhận trứng đầu tiên!');
    expect(screen.getByText('Bạch Hổ · Thường · 7 giờ ấp')).toBeOnTheScreen();
    const image = within(
      screen.getByTestId('starter-egg-art'),
    ).UNSAFE_getByType(Image);
    expect(image.props.source).toEqual({ uri: '/tiger-egg.webp' });
    holdAnimations();
    const stop = jest.fn();
    jest
      .spyOn(Animated, 'loop')
      .mockReturnValue({ reset: jest.fn(), start: jest.fn(), stop });
    fireEvent(image, 'load');
    expect(Animated.timing).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1, useNativeDriver: true }),
    );
    fireEvent.press(screen.getByLabelText('Đóng thông báo nhận trứng'));
    expect(stop).toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    expect(authStorage.getString(key)).toBeUndefined();
    await refresh(earned);
    expect(screen.queryByTestId('starter-egg-dialog')).toBeNull();
  });

  it('waits for the iOS WebP and selects the new egg even with the same product in stock', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    jest.mocked(useReducedMotion).mockReturnValue(false);
    const { refresh } = watch({ ...earned, streak: 0 });
    await waitFor(() => {
      expect(authStorage.getString(key)).toBe('egg1');
    });
    const item = earned.eggs[0];
    const animation = 'https://example.org/egg2.webp';
    await refresh({
      ...earned,
      eggs: [
        item,
        { ...item, design: { ...item.design, animation }, id: 'egg2' },
      ],
    });
    const art = await screen.findByTestId('starter-egg-art');
    const web = within(art).UNSAFE_getByProps({ domStorageEnabled: false });
    const page = web.props.source as { html: string };
    expect(page.html).toContain(animation);
    expect(art).toHaveStyle({ opacity: 0 });
    holdAnimations();
    const start = jest.fn();
    jest
      .spyOn(Animated, 'loop')
      .mockReturnValue({ reset: jest.fn(), start, stop: jest.fn() });
    fireEvent(web, 'message', { nativeEvent: { data: 'ok' } });
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('defers during timed tests and opens the egg inventory, respecting reduced motion', async () => {
    const { open, overview, timed } = watch(before);
    await waitFor(() => {
      expect(authStorage.getString(key)).toBe('');
    });
    timed(true);
    overview.mockResolvedValue(earned);
    expect(screen.queryByTestId('starter-egg-dialog')).toBeNull();
    timed(false);
    await screen.findByTestId('starter-egg-dialog');
    const image = within(
      screen.getByTestId('starter-egg-art'),
    ).UNSAFE_getByType(Image);
    expect(image.props.source).toEqual({ uri: '/tiger.png' });
    fireEvent.press(screen.getByText('Mở kho trứng'));
    expect(open).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('starter-egg-dialog')).toBeNull();
    screen.unmount();
    await openGarden('stored', [], 'eggs');
    expect(screen.getByText('Trứng trong kho')).toBeOnTheScreen();
  });

  it('does not announce a purchased egg when the streak subsequently starts', async () => {
    const { fetchCatalog, refresh } = watch(before);
    await waitFor(() => {
      expect(authStorage.getString(key)).toBe('');
    });
    await refresh({ ...earned, streak: 0 });
    await waitFor(() => {
      expect(authStorage.getString(key)).toBe('egg1');
    });
    await refresh(earned);
    await waitFor(() => {
      expect(authStorage.getString(key)).toBeUndefined();
    });
    expect(fetchCatalog).not.toHaveBeenCalled();
    expect(screen.queryByTestId('starter-egg-dialog')).toBeNull();
  });

  it('never announces old eggs on sign in', async () => {
    const { client, fetchCatalog } = watch(earned);
    await waitFor(() => {
      expect(client.isFetching()).toBe(0);
    });
    expect(fetchCatalog).not.toHaveBeenCalled();
    expect(screen.queryByTestId('starter-egg-dialog')).toBeNull();
  });

  it.each([null, 'silver'])(
    'ignores a non-starter when starterEgg is %s',
    async (starterEgg) => {
      const { refresh } = watch(before, { ...assets, starterEgg });
      await waitFor(() => {
        expect(authStorage.getString(key)).toBe('');
      });
      await refresh(earned);
      await waitFor(() => {
        expect(authStorage.getString(key)).toBeUndefined();
      });
      expect(screen.queryByTestId('starter-egg-dialog')).toBeNull();
    },
  );

  it('restores an unannounced grant after the last study ping in the background', async () => {
    authStorage.set(key, '');
    watch(earned);
    await screen.findByTestId('starter-egg-dialog');
    fireEvent.press(
      screen.getByTestId('starter-egg-backdrop', {
        includeHiddenElements: true,
      }),
    );
    expect(screen.queryByTestId('starter-egg-dialog')).toBeNull();
  });
});

async function showCompanion(
  current: Pet,
  assets: Catalog,
  hasFedToday = false,
) {
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((event, handler) => {
      if (event === 'change') handler('active');
      return { remove: jest.fn() };
    });
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(petsApi, 'overview').mockResolvedValue({
    ...gardenData('stored', [{ ...pet, active: false, id: 'other' }, current]),
    hasFedToday,
  });
  jest.spyOn(petsApi, 'catalog').mockResolvedValue(assets);
  const open = jest.fn();
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
      }
    >
      <ThemeProvider storage={createMMKV()}>
        <FloatingCompanion
          bottom={50}
          hidden={false}
          onOpen={open}
          tab={Paths.Learn}
          top={20}
        />
      </ThemeProvider>
    </QueryClientProvider>,
  );
  const area = await screen.findByTestId('floating-companion-area');
  fireEvent(area, 'layout', {
    nativeEvent: { layout: { height: 740, width: 360 } },
  });
  return open;
}

it('renders the active pet with the same current form animation as the garden and plays in place', async () => {
  jest.mocked(useReducedMotion).mockReturnValue(false);
  const execute = jest.spyOn(petsApi, 'execute');
  const open = await showCompanion(
    { ...pet, animation: '/outdated.webp' },
    {
      ...catalog,
      species: [
        {
          ...species,
          animations: { baby: '/newborn.webp', rare: '/rare.webp' },
        },
      ],
    },
  );
  await waitFor(() => {
    expect(screen.UNSAFE_getByType(Image)).toHaveProperty('props.source', {
      uri: '/newborn.webp',
    });
  });
  const target = screen.getByLabelText('Vuốt ve Bạch Hổ');
  fireEvent.press(target);
  expect(screen.queryByText('Xem chi tiết')).toBeNull();
  expect(open).not.toHaveBeenCalled();
  fireEvent(target, 'longPress');
  fireEvent.press(screen.getByText('Cho ăn'));
  expect(open).toHaveBeenCalledWith('feed');
  expect(execute).not.toHaveBeenCalled();
});

it('opens details from the current tab and disables feeding when the server reports a meal', async () => {
  const open = await showCompanion(pet, catalog, true);
  const target = screen.getByLabelText('Vuốt ve Bạch Hổ');
  fireEvent(target, 'longPress');
  expect(screen.getByText('Đã cho ăn')).toBeDisabled();
  fireEvent.press(screen.getByLabelText('Đóng menu linh thú'));
  expect(screen.queryByText('Ẩn')).toBeNull();
  expect(open).not.toHaveBeenCalled();
  fireEvent(target, 'longPress');
  fireEvent.press(screen.getByText('Xem chi tiết'));
  expect(open).toHaveBeenCalledWith(undefined);
  expect(screen.queryByText('Ẩn')).toBeNull();
});

function touch(locationX: number) {
  return { nativeEvent: { locationX, locationY: 50 } };
}

it('tolerates finger jitter on hold but does not open the menu when stroking', async () => {
  await showCompanion(pet, catalog);
  const target = screen.getByLabelText('Vuốt ve Bạch Hổ');
  fireEvent(target, 'pressIn', touch(40));
  fireEvent(target, 'touchMove', touch(65));
  fireEvent(target, 'longPress');
  expect(screen.queryByText('Cho ăn')).toBeNull();
  fireEvent(target, 'pressOut');
  fireEvent(target, 'pressIn', touch(40));
  fireEvent(target, 'touchMove', touch(43));
  fireEvent(target, 'longPress');
  expect(screen.getByText('Cho ăn')).toBeOnTheScreen();
});

function hideAndRestore() {
  fireEvent.press(screen.getByText('Ẩn'));
  expect(screen.queryByLabelText('Vuốt ve Bạch Hổ')).toBeNull();
  expect(screen.UNSAFE_queryByType(Image)).toBeNull();
  fireEvent.press(screen.getByLabelText('Hiện Bạch Hổ'));
  fireEvent(screen.getByTestId('floating-companion-area'), 'layout', {
    nativeEvent: { layout: { height: 740, width: 360 } },
  });
}

it('hides the floating companion and restores its original animation from the paw button', async () => {
  jest.mocked(useReducedMotion).mockReturnValue(false);
  await showCompanion({ ...pet, animation: '/cub.webp' }, catalog);
  fireEvent(screen.getByLabelText('Vuốt ve Bạch Hổ'), 'longPress');
  hideAndRestore();
  expect(screen.UNSAFE_getByType(Image)).toHaveProperty('props.source', {
    uri: '/cub.webp',
  });
});

it('preserves the exact equipped skin with reduced motion and after hiding', async () => {
  const dress = '/custom-outfit.png';
  await showCompanion(
    { ...pet, skin: 'cloud' },
    { ...catalog, skins: [{ ...product, code: 'cloud', image: dress }] },
  );
  const target = screen.getByLabelText('Vuốt ve Bạch Hổ');
  await waitFor(() => {
    expect(screen.UNSAFE_getByType(Image)).toHaveProperty('props.source', {
      uri: dress,
    });
  });
  fireEvent.press(target);
  expect(screen.getByText('♥')).toBeOnTheScreen();
  fireEvent(target, 'longPress');
  hideAndRestore();
  expect(screen.getByLabelText('Vuốt ve Bạch Hổ')).toBeOnTheScreen();
  expect(screen.UNSAFE_getByType(Image)).toHaveProperty('props.source', {
    uri: dress,
  });
});
