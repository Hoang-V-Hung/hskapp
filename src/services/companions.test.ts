/* eslint-disable no-magic-numbers -- Test inputs and expected server values. */
import {
  type Catalog,
  type Command,
  commandRoute,
  effect,
  eggArt,
  type EggProduct,
  examRewardLabel,
  formatRate,
  type Pet,
  petArt,
  petKey,
  petsApi,
  readyAt,
  type Skin,
  type Species,
  speciesArt,
  tiers,
  transactionId,
} from './companions';
import { instance } from './instance';
import { getAuthSessionVersion } from './storage';

jest.mock('./instance', () => ({
  instance: Object.assign(jest.fn(), { get: jest.fn() }),
}));
jest.mock('./storage', () => ({ getAuthSessionVersion: jest.fn(() => 1) }));

const send = instance as unknown as jest.Mock;
const routes: [Command, string, string, object?][] = [
  [
    { code: 'chu-tuoc-common', kind: 'egg', type: 'buy' },
    'post',
    'purchases',
    { code: 'chu-tuoc-common', kind: 'egg' },
  ],
  [{ id: 'egg', type: 'incubate' }, 'post', 'eggs/egg/incubation'],
  [{ id: 'egg', type: 'hatch' }, 'post', 'eggs/egg/hatch'],
  [{ id: 'pet', type: 'activate' }, 'put', 'companions/pet/active'],
  [
    { code: 'regular', id: 'pet', type: 'feed' },
    'post',
    'companions/pet/feeding',
    { code: 'regular' },
  ],
  [
    { code: 'default', id: 'pet', type: 'equip' },
    'put',
    'companions/pet/skin',
    { code: 'default' },
  ],
  [{ id: 'pet', type: 'remove' }, 'delete', 'companions/pet'],
  [{ type: 'spin' }, 'post', 'gacha'],
  [{ examId: 3, type: 'redeem' }, 'post', 'exams/3/access'],
];
it.each(routes)(
  'matches the server contract for %j',
  (command, method, path, body = undefined) => {
    expect(commandRoute(command)).toEqual({ body, method, path });
  },
);
it('reads versioned catalog, account inventory and exam eligibility separately', async () => {
  const json = jest.fn().mockResolvedValue({});
  const get = instance.get as jest.Mock;
  get.mockReturnValue({ json });
  await petsApi.catalog();
  await petsApi.overview(2);
  await petsApi.examReward(3);
  expect(get.mock.calls.map(([path]) => String(path))).toEqual([
    'pets/catalog',
    'pets/me?page=2',
    'pets/exams/3/reward',
  ]);
  expect(petKey(1)).not.toEqual(petKey(2));
});
it('reuses a v4 request identifier on a retry after losing the response', async () => {
  const id = transactionId();
  expect(id).toMatch(
    /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i,
  );
  expect(transactionId()).not.toBe(id);
  send.mockClear().mockReturnValue({
    json: jest
      .fn()
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValue({ balance: 42 }),
  });
  await expect(petsApi.execute({ type: 'spin' }, id)).rejects.toMatchObject({
    uncertain: true,
  });
  await expect(petsApi.execute({ type: 'spin' }, id)).resolves.toEqual({
    balance: 42,
  });
  expect(send.mock.calls[0]).toEqual([
    'pets/gacha',
    { json: { requestId: id }, method: 'post', retry: 0 },
  ]);
  expect(send.mock.calls[0]).toEqual(send.mock.calls[1]);
});
it('does not use the previous account response after sign-out', async () => {
  send.mockReturnValue({
    json: jest.fn().mockResolvedValue({ balance: 100 }),
  });
  jest.mocked(getAuthSessionVersion).mockReturnValueOnce(1).mockReturnValue(2);
  await expect(
    petsApi.execute({ type: 'spin' }, transactionId()),
  ).rejects.toMatchObject({ uncertain: false });
});
it('uses the configured skill value and the server cooldown without quoting a local price', () => {
  const catalog = { rules: { discount: [3, 17, 29] } } as Catalog;
  const pet = {
    design: { species: { skill: 'discount' } },
    skill: { readyAt: '2026-12-14T00:00:00Z' },
    tier: 'rare',
  } as Pet;
  const now = Date.parse('2026-12-14T00:00:00Z');
  expect(readyAt(pet, now - 1)).toBe(false);
  expect(readyAt(pet, now)).toBe(true);
  expect(effect(pet, catalog)).toBe(17);
  expect(effect({ ...pet, tier: 'baby' }, catalog)).toBe(0);
});
it('formats catalog basis points without replacing zero or rounding fractional rates', () => {
  expect([0, 1, 2125, 10_000].map((value) => formatRate(value))).toEqual([
    '0%',
    '0,01%',
    '21,25%',
    '100%',
  ]);
});

it('distinguishes a pending review from a confirmed exam reward', () => {
  expect(
    examRewardLabel({ spiritStonesAwarded: 0, status: 'pending' }),
  ).toContain('chờ duyệt');
  expect(
    examRewardLabel({ spiritStonesAwarded: 25, status: 'granted' }),
  ).toContain('+25 LT');
});

describe('admin artwork', () => {
  const url = 'https://api.tricehsk.id.vn/api/v1/files/';
  const species: Species = {
    animations: { baby: url + 'baby.webp', rare: url + 'rare.webp' },
    code: 'bach-ho',
    description: '',
    image: url + 'default.png',
    images: { rare: url + 'rare.png' },
    name: 'Bạch Hổ',
    skill: 'exam',
  };
  const catalog = { skins: [], species: [species] } as unknown as Catalog;
  const pet = {
    animation: url + 'baby.webp',
    design: {
      animation: url + 'egg.webp',
      species: { ...species, animations: { baby: url + 'old.webp' } },
      tier: 'shiny',
    },
    image: species.image,
    tier: 'baby',
  } as Pet;
  it('uses the current baby animation even for a pet born from a shiny egg', () => {
    expect(petArt(pet, catalog)).toEqual({
      animation: url + 'baby.webp',
      image: undefined,
      key: 'bach-ho-baby-idle',
    });
    expect(petArt(pet)).toEqual(petArt(pet, catalog));
    expect(eggArt(pet)).toMatchObject({
      animation: url + 'egg.webp',
      key: 'bach-ho-shiny',
    });
  });
  it('prefers the latest catalog over a design snapshot and a stale pet response', () => {
    const stale = { ...pet, animation: url + 'old.webp' };
    expect(petArt(stale, catalog).animation).toBe(url + 'baby.webp');
    expect(petArt({ ...stale, tier: 'rare' }, catalog)).toEqual({
      animation: url + 'rare.webp',
      image: url + 'rare.png',
      key: 'bach-ho-rare-idle',
    });
  });
  it('does not substitute the baby animation for a missing adult form', () => {
    expect(speciesArt(species, 'shiny')).toEqual({
      animation: undefined,
      image: species.image,
      key: 'bach-ho-shiny-idle',
    });
  });
  it('keeps the base animation for an outfit without artwork', () => {
    const dressed = { ...pet, skin: 'cloud' };
    const skin = { code: 'cloud', image: '', species: 'bach-ho' } as Skin;
    expect(petArt(dressed, { ...catalog, skins: [skin] }).animation).toBe(
      url + 'baby.webp',
    );
    expect(
      petArt(dressed, {
        ...catalog,
        skins: [{ ...skin, image: url + 'skin.webp' }],
      }).animation,
    ).toBe(url + 'skin.webp');
  });
  it('separates all 16 forms from the 12 egg animations', () => {
    const keys = new Set<string>();
    for (const code of ['bach-ho', 'thanh-long', 'chu-tuoc', 'cuu-vi-ho']) {
      const item = { code, name: code };
      keys.add(speciesArt(item, 'baby').key);
      for (const tier of tiers) {
        keys.add(speciesArt(item, tier).key);
        keys.add(eggArt({ species: code, tier } as EggProduct).key);
      }
    }
    expect(keys.size).toBe(28);
  });
});

it('separates the available, exhausted and already paid exam states', () => {
  expect(
    examRewardLabel({ spiritStonesAwarded: 0, status: 'available' }),
  ).toContain('Có thưởng');
  expect(
    examRewardLabel({ spiritStonesAwarded: 0, status: 'already-rewarded' }),
  ).toContain('Đã nhận thưởng');
  expect(
    examRewardLabel({ spiritStonesAwarded: 0, status: 'quota' }),
  ).toContain('Đã hết lượt thưởng');
});
