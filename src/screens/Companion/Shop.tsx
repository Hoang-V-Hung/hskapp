import type { Controls } from './useGarden';

import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { useTheme } from '@/theme';
import banquet from '@/theme/assets/images/companions/banquet.webp';
import nutritious from '@/theme/assets/images/companions/nutritious.png';
import premium from '@/theme/assets/images/companions/premium.png';
import regular from '@/theme/assets/images/companions/regular.png';

import {
  effect,
  eggArt,
  type Food,
  formatLT,
  formatRate,
  petArt,
  type PrizeGroup,
  readyAt,
  skillName,
  type Skin,
  speciesArt,
  tierName,
  tiers,
} from '@/services/companions';

import {
  Action,
  Choice,
  Detail,
  Gem,
  Label,
  Meter,
  Panel,
  Tabs,
  ui,
} from './Controls';
import { EvolutionGallery, Picture, SpiritArtwork, Stage } from './SpiritArt';

const bowlSize = 66;
const narrowWidth = 370;
const compactBowlSize = 48;
const bannerText = 16;
const compactBannerText = 14;
const fullRate = 10_000;
export function FoodArt({
  food,
  size = bowlSize,
}: {
  readonly food: Food;
  readonly size?: number;
}) {
  const bowl =
    food.code === 'premium'
      ? premium
      : food.code === 'nutritious'
        ? nutritious
        : regular;
  return (
    <Picture
      art={{ image: food.image, key: food.code }}
      fallback={bowl}
      size={size}
    />
  );
}
export function Foods(controls: Controls) {
  const { active, ask, catalog, garden, go } = controls;
  const { colors } = useTheme();
  const { fontScale, width } = useWindowDimensions();
  const compact = width / fontScale < narrowWidth;
  return (
    <>
      <View
        style={{
          aspectRatio: 1.54,
          backgroundColor: colors.blueTint,
          borderRadius: 18,
          overflow: 'hidden',
          width: '100%',
        }}
      >
        <Image
          accessible={false}
          resizeMode="cover"
          source={banquet}
          style={{ height: '100%', width: '100%' }}
        />
        <View
          style={{ left: '48%', position: 'absolute', right: '4%', top: '14%' }}
        >
          <Label
            bold
            color={colors.inkNavy}
            size={compact ? compactBannerText : bannerText}
          >
            {garden.hasFedToday
              ? 'Hôm nay bạn đã cho linh thú ăn.'
              : 'Mỗi ngày cho linh thú ăn một lần.'}
          </Label>
        </View>
      </View>
      {catalog.foods.map((food) => {
        const count = garden.food[food.code] ?? 0;
        return (
          <Panel compact key={food.code}>
            <Detail
              art={
                <FoodArt
                  food={food}
                  size={compact ? compactBowlSize : bowlSize}
                />
              }
              detail={`+${food.exp} EXP · Có ${count} phần`}
              title={food.name}
            >
              <Offer controls={controls} item={food} />
            </Detail>
            {!!food.description && <Label size={13}>{food.description}</Label>}
            {active && count > 0 ? (
              <Action
                disabled={garden.hasFedToday}
                label={'Cho ăn ' + food.name}
                onPress={() => {
                  ask(
                    { code: food.code, id: active.id, type: 'feed' },
                    'Cho ' + active.design.species.name + ' ăn?',
                    `Dùng ${food.name.toLocaleLowerCase('vi')} cho lượt ăn hôm nay?`,
                    'Cho ăn',
                  );
                }}
                outline
                title={garden.hasFedToday ? 'Đã cho ăn' : 'Cho ăn'}
              />
            ) : undefined}
          </Panel>
        );
      })}
      {catalog.foods.length === 0 && <Label>Chưa có thức ăn đang bán.</Label>}
      <Action
        onPress={() => {
          go('wallet');
        }}
        outline
        title="Cách nhận thức ăn miễn phí"
      />
    </>
  );
}

export function Wardrobe(controls: Controls) {
  const { ask, catalog, garden, pet } = controls;
  const [choice, setChoice] = useState(pet?.skin ?? 'default');
  if (!pet) return;
  const skins = catalog.skins.filter(
    (item) => item.species === pet.design.species.code,
  );
  const selected = skins.find((item) => item.code === choice);
  const equipped = choice === (pet.skin ?? 'default');
  const owned = choice === 'default' || garden.skins.includes(choice);
  const art = petArt({ ...pet, skin: choice }, catalog);
  return (
    <>
      <Stage art={art} caption={selected?.name ?? 'Trang phục mặc định'} />
      <View style={ui.grid}>
        {[{ code: 'default', name: 'Mặc định' }, ...skins].map((item) => (
          <View key={item.code} style={{ minHeight: 128, width: '48%' }}>
            <Choice
              active={choice === item.code}
              label={item.name}
              onPress={() => {
                setChoice(item.code);
              }}
            >
              <SpiritArtwork
                art={petArt({ ...pet, skin: item.code }, catalog)}
                size={72}
              />
              <Label bold center>
                {item.name.replace(pet.design.species.name + ' · ', '')}
              </Label>
              <Label size={12}>
                {item.code === (pet.skin ?? 'default')
                  ? 'Đang mặc'
                  : !('price' in item) || garden.skins.includes(item.code)
                    ? 'Đã sở hữu'
                    : formatLT(item.price)}
              </Label>
            </Choice>
          </View>
        ))}
      </View>
      {selected && !selected.image ? (
        <Label size={13}>
          Chưa có ảnh riêng cho trang phục này. Hình trên là diện mạo gốc.
        </Label>
      ) : undefined}
      {!!selected?.description && <Label>{selected.description}</Label>}
      {owned ? (
        <Action
          disabled={equipped}
          onPress={() => {
            ask(
              { code: choice, id: pet.id, type: 'equip' },
              'Thay trang phục?',
              selected?.name ?? 'Trở về trang phục mặc định.',
              'Xác nhận',
            );
          }}
          title={equipped ? 'Đang mặc' : 'Mặc trang phục'}
        />
      ) : selected ? (
        <View style={ui.spread}>
          <Label bold>Mua trang phục</Label>
          <Offer controls={controls} item={selected} />
        </View>
      ) : undefined}
    </>
  );
}

function Offer({
  controls,
  item,
}: {
  readonly controls: Controls;
  readonly item: Food | Skin;
}) {
  const { active, ask, catalog, garden, now } = controls;
  const { code, name, price } = item;
  const kind = 'exp' in item ? 'food' : 'skin';
  // The API quotes the list price. Only the purchase response contains the actual discount.
  const discount =
    active?.design.species.skill === 'discount' &&
    effect(active, catalog) > 0 &&
    catalog.rules.discountLimit > 0 &&
    readyAt(active, now);
  const insufficient = garden.balance < price && !discount;
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Action
        disabled={insufficient}
        label={'Mua ' + name + ' ' + formatLT(price)}
        onPress={() => {
          ask(
            { code, kind, type: 'buy' },
            'Mua ' + name + '?',
            discount
              ? 'Giá niêm yết ' +
                  formatLT(price) +
                  '. Ưu đãi đủ điều kiện sẽ được áp dụng khi mua.'
              : 'Thanh toán ' + formatLT(price) + '.',
            'Mua ngay',
          );
        }}
        small
        title={(discount ? 'Giá · ' : 'Mua · ') + formatLT(price)}
      />
      {discount ? <Label size={12}>Xét ưu đãi</Label> : undefined}
      {insufficient ? (
        <Label size={12}>Thiếu {formatLT(price - garden.balance)}</Label>
      ) : undefined}
    </View>
  );
}

const categories = [
  ['eggs', 'Trứng'],
  ['food', 'Thức ăn'],
  ['gacha', 'Gacha'],
] as const;
export function Shop({
  controls,
  eggCode = undefined,
  onEggChange,
  section,
}: {
  readonly controls: Controls;
  readonly eggCode?: string;
  readonly onEggChange: (code: string) => void;
  readonly section: 'eggs' | 'evolution' | 'food' | 'gacha';
}) {
  return (
    <>
      {section !== 'evolution' && (
        <Tabs
          onSelect={(key) => {
            controls.go(key === 'eggs' ? 'shop' : key);
          }}
          underline
          value={section}
          values={categories}
        />
      )}
      {section === 'food' ? (
        <Foods {...controls} />
      ) : section === 'gacha' ? (
        <Gacha {...controls} />
      ) : (
        <EggShop
          {...controls}
          eggCode={eggCode}
          onEggChange={onEggChange}
          preview={section === 'evolution'}
        />
      )}
    </>
  );
}
function EggShop({
  ask,
  catalog,
  eggCode = undefined,
  garden,
  go,
  onEggChange,
  preview,
}: {
  readonly eggCode?: string;
  readonly onEggChange: (code: string) => void;
  readonly preview: boolean;
} & Controls) {
  const { colors } = useTheme();
  const [previewCode, setPreviewCode] = useState<string>();
  const available = catalog.eggs.filter((egg) =>
    catalog.species.some((species) => species.code === egg.species),
  );
  const selected =
    available.find((egg) => egg.code === eggCode) ??
    available.find((egg) => egg.tier === 'common') ??
    available.at(0);
  const tier = selected?.tier;
  const eggs = available.filter((egg) => egg.tier === tier);
  const species = catalog.species.find(
    (item) => item.code === selected?.species,
  );
  const price = selected?.price;
  const previewSpecies =
    catalog.species.find((item) => item.code === previewCode) ?? species;
  const inGacha =
    tier &&
    catalog.prizes[tier].some(
      (item) => item.enabled && item.code === selected.code,
    );
  if (preview && previewSpecies)
    return (
      <>
        <EvolutionGallery
          current={previewSpecies}
          initialForm={tier}
          items={catalog.species}
          onSelect={setPreviewCode}
          skillTitle={skillName[previewSpecies.skill]}
        />
        <Action
          onPress={() => {
            go('shop');
          }}
          title="Xem trứng"
        />
      </>
    );
  return (
    <>
      <View style={ui.line}>
        {tiers
          .filter((group) => available.some((item) => item.tier === group))
          .map((group) => (
            <Choice
              active={tier === group}
              key={group}
              label={'Trứng ' + tierName[group]}
              onPress={() => {
                const options = available.filter((item) => item.tier === group);
                const next =
                  options.find((item) => item.species === selected?.species) ??
                  options.at(0);
                if (next && group !== tier) onEggChange(next.code);
              }}
            >
              <Label
                bold
                color={tier === group ? colors.blueAccent : colors.inkNavy}
                size={16}
              >
                {tierName[group]}
              </Label>
            </Choice>
          ))}
      </View>
      {!selected || !species || !tier ? (
        <Label center>Cửa hàng chưa có trứng.</Label>
      ) : (
        <>
          <Stage
            art={eggArt(selected)}
            incubationHours={selected.hours}
            warm={tier === 'shiny'}
          />
          <View style={[ui.grid, { gap: 7 }]}>
            {eggs.map((egg) => (
              <View
                key={egg.code}
                style={{ flexBasis: '21%', flexGrow: 1, minWidth: 60 }}
              >
                <Choice
                  active={egg.code === selected.code}
                  label={egg.name}
                  onPress={() => {
                    onEggChange(egg.code);
                  }}
                >
                  <SpiritArtwork art={eggArt(egg)} size={60} />
                  <Label bold center size={13}>
                    {
                      catalog.species.find((item) => item.code === egg.species)
                        ?.name
                    }
                  </Label>
                </Choice>
              </View>
            ))}
          </View>
          <Detail
            art={<SpiritArtwork art={speciesArt(species, tier)} size={64} />}
            detail={skillName[species.skill]}
            title={'Trứng ' + species.name}
          >
            <Action
              onPress={() => {
                setPreviewCode(species.code);
                go('evolution');
              }}
              outline
              small
              title="Xem thử"
            />
          </Detail>
          {!!(selected.description || species.description) && (
            <Label>{selected.description || species.description}</Label>
          )}
          {price == undefined ? (
            inGacha ? (
              <Action
                onPress={() => {
                  go('gacha');
                }}
                title="Đến Gacha"
              />
            ) : (
              <Label center>Trứng này hiện không được bán.</Label>
            )
          ) : (
            <>
              <Action
                disabled={garden.balance < price}
                onPress={() => {
                  ask(
                    { code: selected.code, kind: 'egg', type: 'buy' },
                    'Mua trứng ' + species.name + '?',
                    `${tierName[tier]} · ${selected.hours} giờ ấp. Trứng sẽ vào kho sau khi thanh toán ${formatLT(price)}.`,
                    'Mua trứng',
                  );
                }}
                title={'Mua trứng · ' + formatLT(price)}
              />
              {garden.balance < price && (
                <Action
                  onPress={() => {
                    go('wallet');
                  }}
                  outline
                  title={
                    'Thiếu ' + formatLT(price - garden.balance) + ' · Cách nhận'
                  }
                />
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
function Gacha({ ask, catalog, garden, go }: Controls) {
  const { colors } = useTheme();
  const [open, setOpen] = useState<PrizeGroup>();
  const labels = { ...tierName, food: 'Thức ăn' };
  const groups: PrizeGroup[] = [...tiers, 'food'];
  const prize = catalog.eggs.find(
    (item) =>
      item.tier === 'shiny' &&
      catalog.prizes.shiny.some(
        (entry) => entry.enabled && entry.code === item.code,
      ),
  );
  const food =
    catalog.foods.find((item) =>
      catalog.prizes.food.some(
        (entry) => entry.enabled && entry.code === item.code,
      ),
    ) ?? catalog.foods.find((item) => item.code === catalog.dailyFood);
  const common =
    catalog.eggs.find((item) =>
      catalog.prizes.common.some(
        (entry) => entry.enabled && entry.code === item.code,
      ),
    ) ?? catalog.eggs.find((item) => item.tier === 'common');
  return (
    <>
      {prize ? (
        <Stage
          art={eggArt(prize)}
          caption="Phần thưởng minh họa"
          compact
          warm
        />
      ) : undefined}
      <View style={ui.spread}>
        <Label bold size={19}>
          Gacha linh thú
        </Label>
        <Label bold color={colors.blueAccent}>
          {garden.pity} lượt chưa trúng Lấp lánh
        </Label>
      </View>
      <View style={{ gap: 7 }}>
        <Meter
          fraction={catalog.rates.shiny / fullRate}
          label="Tỷ lệ cơ bản nhận trứng Lấp lánh"
        />
        <Label>
          Tỷ lệ cơ bản nhận trứng Lấp lánh · {formatRate(catalog.rates.shiny)}
        </Label>
      </View>
      <Action
        disabled={garden.balance < catalog.spinPrice}
        onPress={() => {
          ask(
            { type: 'spin' },
            'Quay Gacha?',
            'Dùng ' +
              formatLT(catalog.spinPrice) +
              ' để nhận ngẫu nhiên trứng hoặc thức ăn.',
            'Quay ngay',
          );
        }}
        title={'Quay 1 lần · ' + formatLT(catalog.spinPrice)}
      />
      {garden.balance < catalog.spinPrice && (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => {
            go('wallet');
          }}
          style={ui.center}
        >
          <Label bold center color={colors.blueAccent}>
            Thiếu {formatLT(catalog.spinPrice - garden.balance)} · Cách nhận
          </Label>
        </Pressable>
      )}
      <Panel>
        <Label bold size={18}>
          Tỷ lệ cơ bản
        </Label>
        <View>
          {groups.map((group) => {
            const choices = catalog.prizes[group].filter(
              (item) => item.enabled,
            );
            return (
              <View
                key={group}
                style={
                  group === groups[0]
                    ? undefined
                    : {
                        borderTopColor: colors.panelBorder,
                        borderTopWidth: StyleSheet.hairlineWidth,
                      }
                }
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open === group }}
                  disabled={choices.length === 0}
                  onPress={() => {
                    setOpen(open === group ? undefined : group);
                  }}
                  style={[ui.spread, { minHeight: 42 }]}
                >
                  <View style={ui.line}>
                    <View style={{ alignItems: 'center', width: 38 }}>
                      {group === 'food' && food ? (
                        <FoodArt food={food} size={36} />
                      ) : group === 'common' && common ? (
                        <SpiritArtwork art={eggArt(common)} size={36} />
                      ) : group === 'shiny' ? (
                        <Label color={colors.rankGold} size={29}>
                          ✦
                        </Label>
                      ) : (
                        <Gem size={30} />
                      )}
                    </View>
                    <Label bold size={15}>
                      {labels[group]}
                    </Label>
                  </View>
                  <Label bold color={colors.blueAccent} size={16}>
                    {formatRate(catalog.rates[group])}
                  </Label>
                </Pressable>
                {open === group &&
                  choices.map((item) => (
                    <View
                      key={item.code}
                      style={[ui.spread, { paddingVertical: 6 }]}
                    >
                      <Label size={13}>
                        {(group === 'food' ? catalog.foods : catalog.eggs).find(
                          (product) => product.code === item.code,
                        )?.name ?? item.code}
                      </Label>
                      <Label bold size={13}>
                        × {item.quantity}
                      </Label>
                    </View>
                  ))}
              </View>
            );
          })}
        </View>
      </Panel>
    </>
  );
}
