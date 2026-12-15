import { getFormErrors } from './auth/formErrors';
import { instance } from './instance';
import { getAuthSessionVersion } from './storage';

export type Art = { animation?: string; image?: string; key: string };
export type Catalog = {
  dailyFood: string;
  eggs: EggProduct[];
  foods: Food[];
  prizes: Record<
    PrizeGroup,
    { code: string; enabled: boolean; quantity: number; weight: number }[]
  >;
  rates: Record<PrizeGroup, number>;
  rules: {
    bonusLimit: number;
    discountDays: number;
    discountLimit: number;
  } & Record<Skill, number[]>;
  skins: Skin[];
  species: Species[];
  spinPrice: number;
  starterEgg: null | string;
  version: number;
};
export type Command =
  | { code: string; id: string; type: 'equip' | 'feed' }
  | { code: string; kind: 'egg' | 'food' | 'skin'; type: 'buy' }
  | { examId: number; type: 'redeem' }
  | { id: string; type: 'activate' | 'hatch' | 'incubate' | 'remove' }
  | { type: 'spin' };
export type Egg = {
  design: Design;
  hatchAt: null | string;
  id: string;
  status: 'incubating' | 'ready' | 'stored';
};
export type EggProduct = {
  animation?: string;
  hours: number;
  price: null | number;
  species: string;
  tier: Tier;
} & Item;
export type ExamReward = {
  spiritStonesAwarded: number;
  status:
    | 'already-rewarded'
    | 'available'
    | 'granted'
    | 'not-eligible'
    | 'pending'
    | 'quota'
    | 'rejected';
};
export type Food = { exp: number; price: number } & Item;
export type Form = 'baby' | Tier;
export type Garden = {
  balance: number;
  canSwitch: boolean;
  catalogVersion: number;
  companions: Pet[];
  eggs: Egg[];
  food: Record<string, number>;
  hasFedToday: boolean;
  hasMoreEggs: boolean;
  page: number;
  pity: number;
  serverNow: string;
  skins: string[];
  streak: number;
};
export type Item = {
  code: string;
  description: string;
  image: string;
  name: string;
};
export type Pet = {
  active: boolean;
  animation: string;
  design: Design;
  exp: number;
  id: string;
  image: string;
  level: number;
  skill: { readyAt?: string; usedByMonth?: Record<string, number> };
  skin: null | string;
  tier: Form;
};
export type PrizeGroup = 'food' | Tier;
export type Result = {
  balance: number;
  canAttempt?: boolean;
  catalogVersion: number;
  code?: string;
  companion?: Pet;
  discount?: number;
  egg?: Omit<Egg, 'status'>;
  group?: PrizeGroup;
  guaranteed?: boolean;
  kind?: 'egg' | 'food' | 'skin';
  left?: number;
  paid?: number;
  pity?: number;
  quantity?: number;
};
export type Skin = { price: number; species: string } & Item;
export type Species = {
  animations: Partial<Record<Form, string>>;
  images?: Partial<Record<Form, string>>;
  skill: Skill;
} & Item;
export type SpeciesLook = Partial<
  Pick<Species, 'animations' | 'description' | 'image' | 'images'>
> &
  Pick<Species, 'code' | 'name'>;
export type Tier = 'common' | 'rare' | 'shiny';
type Design = {
  animation?: string;
  hours: number;
  image: string;
  product: string;
  species: Species;
  tier: Tier;
};
type Skill = 'discount' | 'exam' | 'resource' | 'streak';

function firstPath(...paths: (string | undefined)[]) {
  return paths.find((value) => value?.trim())?.trim();
}

// A product's tier is fixed. A pet's form is returned separately by the server.
export function eggArt(item: EggProduct | Pick<Egg, 'design'>): Art {
  const design = 'design' in item ? item.design : item;
  const code =
    typeof design.species === 'string' ? design.species : design.species.code;
  return {
    animation: firstPath(design.animation),
    image: firstPath(design.image),
    key: code + '-' + design.tier,
  };
}
// Display only. All grants, including bonuses and daily limits, come from the server.
const pkRewards = [
  { draw: 11, loss: 8, minimum: 7, win: 14 },
  { draw: 10, loss: 7, minimum: 4, win: 12 },
  { draw: 8, loss: 6, minimum: 1, win: 10 },
] as const;

export function examRewardLabel(reward: ExamReward) {
  if (reward.status === 'granted')
    return '+' + formatLT(reward.spiritStonesAwarded) + ' từ bài thi';
  const labels = {
    'already-rewarded': 'Đã nhận thưởng cho nhóm đề này.',
    available: 'Có thưởng · Trả lời ít nhất 80% số câu để được xét thưởng.',
    'not-eligible': 'Bài làm chưa đủ điều kiện nhận Linh Thạch.',
    pending: 'Đang chờ duyệt · Lượt thưởng được giữ theo ngày nộp.',
    quota: 'Đã hết lượt thưởng · Tối đa 1 đề/ngày và 4 đề trong 7 ngày.',
    rejected: 'Bài làm không được duyệt thưởng Linh Thạch.',
  };
  return labels[reward.status];
}
export function pkBaseReward(level: number) {
  return pkRewards.find((group) => level >= group.minimum) ?? pkRewards[2];
}
// The catalog reports basis points, including zero. Pity is a counter, not a rate.
export function formatRate(basisPoints: number) {
  const basisPointsPerPercent = 100;
  return (
    (basisPoints / basisPointsPerPercent).toLocaleString('vi-VN', {
      maximumFractionDigits: 2,
    }) + '%'
  );
}
export function petArt(pet: Pet, catalog?: Catalog): Art {
  const snapshot = pet.design.species;
  const current = catalog?.species.find((item) => item.code === snapshot.code);
  const skin = firstPath(
    catalog?.skins.find(
      (item) => item.code === pet.skin && item.species === snapshot.code,
    )?.image,
  );
  const base = speciesArt(current ?? snapshot, pet.tier);
  if (skin) return { animation: skin, image: skin, key: base.key };
  // Without the live catalog /pets/me already includes artwork resolved for
  // the current form. The species embedded in the egg can predate an admin edit.
  if (current && (base.image || base.animation)) return base;
  const animation = firstPath(pet.animation);
  const image = firstPath(pet.image);
  if (!image && !animation) return base;
  return {
    animation,
    image:
      animation && animation !== image && image === snapshot.image
        ? undefined
        : image,
    key: base.key,
  };
}

export function speciesArt(species: SpeciesLook, form: Form): Art {
  const animation = firstPath(species.animations?.[form]);
  const image = firstPath(
    species.images?.[form],
    animation ? undefined : species.image,
  );
  return { animation, image, key: species.code + '-' + form + '-idle' };
}

export const tiers: Tier[] = ['common', 'rare', 'shiny'];
export const tierName: Record<Form, string> = {
  baby: 'Sơ sinh',
  common: 'Thường',
  rare: 'Hiếm',
  shiny: 'Lấp lánh',
};
export const skillName: Record<Skill, string> = {
  discount: 'Ưu đãi cửa hàng',
  exam: 'Vé Bạch Hổ',
  resource: 'Gia tăng Linh Thạch',
  streak: 'Bảo vệ chuỗi học',
};
const serverFailure = 500;
export const formatLT = (amount: number) =>
  amount.toLocaleString('vi-VN') + ' LT';
export const petKey = (account: number | string) => ['pets', account] as const;
export function commandRoute(command: Command) {
  switch (command.type) {
    case 'activate': {
      return { method: 'put', path: 'companions/' + command.id + '/active' };
    }
    case 'buy': {
      return {
        body: { code: command.code, kind: command.kind },
        method: 'post',
        path: 'purchases',
      };
    }
    case 'equip': {
      return {
        body: { code: command.code },
        method: 'put',
        path: 'companions/' + command.id + '/skin',
      };
    }
    case 'feed': {
      return {
        body: { code: command.code },
        method: 'post',
        path: 'companions/' + command.id + '/feeding',
      };
    }
    case 'hatch': {
      return { method: 'post', path: 'eggs/' + command.id + '/hatch' };
    }
    case 'incubate': {
      return { method: 'post', path: 'eggs/' + command.id + '/incubation' };
    }
    case 'redeem': {
      return { method: 'post', path: `exams/${command.examId}/access` };
    }
    case 'remove': {
      return { method: 'delete', path: 'companions/' + command.id };
    }
    case 'spin': {
      return { method: 'post', path: 'gacha' };
    }
  }
}
export function effect(pet: Pet, catalog: Catalog) {
  return skillEffect(pet.design.species.skill, pet.tier, catalog);
}

export function readyAt(pet: Pet, now: number) {
  return !pet.skill.readyAt || Date.parse(pet.skill.readyAt) <= now;
}
export function skillEffect(skill: Skill, form: Form, catalog: Catalog) {
  return form === 'baby' ? 0 : catalog.rules[skill][tiers.indexOf(form)];
}

// UUIDs identify retries of a single command. Hermes may not expose Web Crypto.
export class PetRequestError extends Error {
  constructor(
    message: string,
    readonly uncertain: boolean,
  ) {
    super(message);
    this.name = 'PetRequestError';
  }
}
export function transactionId() {
  const api = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (api?.randomUUID) return api.randomUUID();
  const mask = 3,
    radix = 16,
    variant = 8;
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replaceAll(/[xy]/g, (key) => {
    const digit = Math.floor(Math.random() * radix);
    return (key === 'x' ? digit : (digit & mask) | variant).toString(radix);
  });
}
const read = async <T>(path: string, signal?: AbortSignal) =>
  instance.get('pets/' + path, { signal }).json<T>();
export const petsApi = {
  catalog: (signal?: AbortSignal) => read<Catalog>('catalog', signal),
  examReward: (examId: number, signal?: AbortSignal) =>
    read<ExamReward>(`exams/${examId}/reward`, signal),
  async execute(command: Command, requestId: string) {
    const { body, method, path } = commandRoute(command);
    const session = getAuthSessionVersion();
    try {
      const response = await instance('pets/' + path, {
        json: { ...body, requestId },
        method,
        retry: 0,
      }).json<Result>();
      if (session !== getAuthSessionVersion())
        throw new Error('Phiên đăng nhập đã thay đổi.');
      return response;
    } catch (error) {
      const status = (error as { response?: Response } | undefined)?.response
        ?.status;
      const uncertain =
        (!status || status >= serverFailure) &&
        session === getAuthSessionVersion();
      const { form } = await getFormErrors(
        error,
        'Không thể thực hiện thao tác. Vui lòng thử lại.',
      );
      throw new PetRequestError(
        uncertain
          ? 'Chưa xác nhận được giao dịch. Thử lại để kiểm tra cùng giao dịch này.'
          : (form ?? 'Không thể thực hiện thao tác.'),
        uncertain,
      );
    }
  },
  overview: (page = 1, signal?: AbortSignal) =>
    read<Garden>(`me?page=${page}`, signal),
};
