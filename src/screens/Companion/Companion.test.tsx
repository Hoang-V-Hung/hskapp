/* eslint-disable no-magic-numbers, unicorn/no-null -- The API returns numeric values and explicit nulls for unavailable products. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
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

import { StudyIcon } from '@/components/atoms/StudyIcon';

import {
  type Catalog,
  type Egg,
  type Garden,
  type Pet,
  PetRequestError,
  petsApi,
  type Species,
  tiers,
} from '@/services/companions';

import { shopScenes } from './artwork';
import Companion, { PetEntry } from './Companion';
import { FloatingCompanion } from './FloatingCompanion';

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
  page?: 'feed',
  assets = catalog,
  garden = gardenData(status, companions),
) {
  jest.spyOn(petsApi, 'catalog').mockResolvedValue(assets);
  jest.spyOn(petsApi, 'overview').mockResolvedValue(garden);
  const goBack = jest.fn();
  const props = {
    navigation: { goBack },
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
  await screen.findByText('42 LT');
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

it('shows the garden mascot from the catalog without granting a pet or changing the balance', async () => {
  jest.mocked(useReducedMotion).mockReturnValue(false);
  const data = { ...gardenData('stored', []), eggs: [] };
  const dragon = {
    ...species,
    animations: { baby: '/little-dragon.webp' },
    code: 'thanh-long',
  };
  jest
    .spyOn(petsApi, 'catalog')
    .mockResolvedValue({ ...catalog, species: [species, dragon] });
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
  await waitFor(() => {
    expect(screen.UNSAFE_getByType(Image)).toHaveProperty('props.source', {
      uri: '/little-dragon.webp',
    });
  });
  expect(screen.getByText('42 LT')).toBeOnTheScreen();
  fireEvent.press(screen.getByText('Khám phá vườn linh thú'));
  expect(open).toHaveBeenCalledTimes(1);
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
  fireEvent.press(screen.getByTestId('app-alert-button-1'));
  expect(await screen.findByText('Bạch Hổ · Cấp 3 · 69 EXP')).toBeOnTheScreen();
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
