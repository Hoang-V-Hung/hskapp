import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

import {
  type Catalog,
  effect,
  type Egg,
  eggArt,
  formatLT,
  type Pet,
  petArt,
  skillName,
  speciesArt,
  tierName,
} from '@/services/companions';

import { Action, Choice, Detail, Label, Meter, Panel, ui } from './Controls';
import { EvolutionGallery, SpiritArtwork, Stage } from './SpiritArt';
import { type Controls, usePetOverview, useServerTime } from './useGarden';

const hour = 3600,
  minute = 60,
  second = 1000;
export function Care(props: Controls) {
  const { ask, catalog, garden, go, now, pet, select } = props;
  const { colors } = useTheme();
  const first =
    garden.eggs.find((egg) => egg.status !== 'stored') ?? garden.eggs.at(0);
  const [preview, setPreview] = useState<string>();
  const species =
    catalog.species.find((item) => item.code === preview) ??
    catalog.species.at(0);
  const welcome = catalog.eggs.find((item) => item.code === catalog.starterEgg);
  if (!pet) {
    const egg = first ?? welcome;
    return (
      <>
        {egg ? (
          <Stage art={eggArt(egg)} caption="Chạm vào trứng" />
        ) : species ? (
          <EvolutionGallery
            current={species}
            items={catalog.species}
            onSelect={setPreview}
          />
        ) : undefined}
        <View style={[ui.center, { gap: 3 }]}>
          <Label bold center size={21}>
            {first
              ? first.status === 'ready'
                ? 'Trứng đã sẵn sàng nở'
                : first.status === 'incubating'
                  ? 'Trứng đang được ấp'
                  : 'Trứng đang chờ ấp'
              : welcome
                ? 'Trứng khởi đầu'
                : 'Gặp bạn đồng hành'}
          </Label>
          <Label center size={16}>
            {first
              ? first.design.species.name + ' · ' + tierName[first.design.tier]
              : welcome
                ? welcome.name + ' · Học tập để nhận trứng khởi đầu.'
                : 'Chọn trứng trong cửa hàng để bắt đầu nuôi linh thú.'}
          </Label>
        </View>
        <Action
          onPress={() => {
            go(first ? 'eggs' : 'shop');
          }}
          title={first ? 'Mở kho trứng' : 'Khám phá cửa hàng'}
        />
        <SkillGuide {...props} />
      </>
    );
  }
  return (
    <>
      <Stage
        art={petArt(pet, catalog)}
        caption="Thử xoa đầu, chạm mũi hoặc cù bụng"
        tag={
          <Label bold color={colors.primaryAction} size={12}>
            {tierName[pet.tier]}
          </Label>
        }
        warm={pet.tier === 'shiny'}
      />
      <View style={ui.stack}>
        <View style={ui.spread}>
          <Label bold size={24}>
            {pet.design.species.name}
          </Label>
          <Label bold color={colors.blueAccent} size={16}>
            Cấp {pet.level}
          </Label>
        </View>
        <View style={ui.spread}>
          <Label>{pet.active ? 'Đang đồng hành' : 'Trong bộ sưu tập'}</Label>
          <Label bold color={colors.primaryAction}>
            {pet.exp} EXP
          </Label>
        </View>
        <View style={ui.line}>
          <View style={ui.fill}>
            {pet.active ? (
              <Action
                disabled={garden.hasFedToday}
                onPress={() => {
                  go('feed');
                }}
                title={garden.hasFedToday ? 'Đã cho ăn' : 'Cho ăn'}
              />
            ) : (
              <Action
                disabled={!garden.canSwitch}
                onPress={() => {
                  ask(
                    { id: pet.id, type: 'activate' },
                    'Đổi bạn đồng hành?',
                    pet.design.species.name +
                      ' sẽ đồng hành cùng bạn. Thời gian hồi kỹ năng được giữ nguyên.',
                    'Đổi linh thú',
                  );
                }}
                title={garden.canSwitch ? 'Đồng hành' : 'Đã đổi tuần này'}
              />
            )}
          </View>
          <View style={ui.fill}>
            <Action
              onPress={() => {
                go('skins');
              }}
              outline
              title="Trang phục"
            />
          </View>
        </View>
        {pet.active && garden.hasFedToday ? (
          <Label size={13}>
            Bạn đã cho ăn hôm nay. Hãy quay lại vào ngày mai.
          </Label>
        ) : undefined}
        {pet.skin ? (
          <Label size={13}>
            Đang mặc ·{' '}
            {catalog.skins.find((item) => item.code === pet.skin)?.name ??
              pet.skin}
          </Label>
        ) : undefined}
      </View>
      <View style={ui.spread}>
        <Label bold size={18}>
          Bộ sưu tập
        </Label>
        <Label>{garden.companions.length} linh thú</Label>
      </View>
      <View style={[ui.grid, { gap: 8 }]}>
        {garden.companions.map((item) => (
          <View key={item.id} style={{ width: 76 }}>
            <Choice
              active={item.id === pet.id}
              label={`${item.design.species.name} cấp ${item.level}${item.active ? ', đang đồng hành' : ''}`}
              onPress={() => {
                select(item.id);
              }}
            >
              <SpiritArtwork art={petArt(item, catalog)} size={56} />
              {item.active ? (
                <StudyIcon color={colors.primary} name="done" size={17} />
              ) : (
                <Label size={12}>Cấp {item.level}</Label>
              )}
            </Choice>
          </View>
        ))}
        <Pressable
          accessibilityLabel="Đến kho trứng"
          accessibilityRole="button"
          onPress={() => {
            go('eggs');
          }}
          style={{
            alignItems: 'center',
            backgroundColor: colors.primaryLight,
            borderColor: colors.fieldBorder,
            borderRadius: 16,
            borderStyle: 'dashed',
            borderWidth: 1,
            justifyContent: 'center',
            width: 76,
          }}
        >
          <Label color={colors.blueAccent} size={24}>
            +
          </Label>
        </Pressable>
      </View>
      <Skill catalog={catalog} now={now} pet={pet} />
      <SkillGuide {...props} />
      {!pet.active && (
        <Action
          danger
          onPress={() => {
            ask(
              { id: pet.id, type: 'remove' },
              'Xóa ' + pet.design.species.name + '?',
              `Linh thú cấp ${pet.level} và tiến trình nuôi sẽ bị xóa vĩnh viễn.`,
              'Xóa vĩnh viễn',
            );
          }}
          title="Xóa linh thú"
        />
      )}
    </>
  );
}
export function Incubation({
  controls,
  offset,
}: {
  readonly controls: Controls;
  readonly offset: number;
}) {
  const [page, setPage] = useState(1);
  const { ask, garden, go } = controls;
  const more = usePetOverview(page, page > 1);
  const current = page === 1 ? garden : more.data;
  const busy = garden.eggs.find((egg) => egg.status !== 'stored');
  const stored = current?.eggs.filter((egg) => egg.status === 'stored') ?? [];
  return (
    <>
      {busy ? (
        <Incubator controls={controls} egg={busy} offset={offset} />
      ) : (
        <Detail
          detail="Mỗi lần có thể ấp một trứng."
          icon="clock"
          title="Máy ấp đang trống"
        />
      )}
      <View style={ui.spread}>
        <Label bold size={18}>
          Trứng trong kho
        </Label>
        <Action
          onPress={() => {
            go('shop');
          }}
          outline
          small
          title="Mua trứng"
        />
      </View>
      {!current && (
        <Action
          loading={more.isFetching}
          onPress={() => {
            void more.refetch();
          }}
          outline
          title="Tải lại kho trứng"
        />
      )}
      {current && stored.length === 0 ? (
        <Label>
          {busy ? 'Không có trứng chờ ấp.' : 'Bạn chưa có trứng trong kho.'}
        </Label>
      ) : undefined}
      {stored.map((egg) => (
        <Panel compact key={egg.id}>
          <Detail
            art={<SpiritArtwork art={eggArt(egg)} size={65} />}
            detail={`${tierName[egg.design.tier]} · ${egg.design.hours} giờ`}
            title={egg.design.species.name}
          >
            <Action
              disabled={!!busy}
              onPress={() => {
                ask(
                  { id: egg.id, type: 'incubate' },
                  'Ấp trứng ' + egg.design.species.name + '?',
                  `Trứng sẽ nở sau ${egg.design.hours} giờ. Không thể đổi trứng trong khi ấp.`,
                  'Bắt đầu ấp',
                );
              }}
              small
              title="Ấp trứng"
            />
          </Detail>
        </Panel>
      ))}
      {page > 1 || current?.hasMoreEggs ? (
        <View style={ui.spread}>
          <Action
            disabled={page === 1}
            onPress={() => {
              setPage(page - 1);
            }}
            outline
            small
            title="Trước"
          />
          <Label>Trang {page}</Label>
          <Action
            disabled={!current?.hasMoreEggs}
            onPress={() => {
              setPage(page + 1);
            }}
            outline
            small
            title="Sau"
          />
        </View>
      ) : undefined}
    </>
  );
}
function describeSkill(pet: Pet, catalog: Catalog) {
  const { skill } = pet.design.species;
  if (pet.tier === 'baby') return 'Kỹ năng sẽ mở khi linh thú tiến hóa.';
  const value = effect(pet, catalog);
  switch (skill) {
    case 'discount': {
      return `Giảm ${value}% cho một lần mua thức ăn hoặc trang phục, tối đa ${formatLT(catalog.rules.discountLimit)}. Hồi sau ${catalog.rules.discountDays} ngày.`;
    }
    case 'exam': {
      return `Mở một đề trong Học tập → Đề thi HSK bằng vé Bạch Hổ. Vé hồi sau ${value} ngày.`;
    }
    case 'resource': {
      return `Thêm ${value}% Linh Thạch khi điểm danh, đấu PK và thi thử, tối đa ${formatLT(catalog.rules.bonusLimit)}/ngày.`;
    }
    case 'streak': {
      return `Bảo vệ chuỗi học tối đa ${value} lượt mỗi tháng. Ngày được bảo vệ chỉ giữ chuỗi.`;
    }
  }
}

function Incubator({
  controls,
  egg,
  offset,
}: {
  readonly controls: Controls;
  readonly egg: Egg;
  readonly offset: number;
}) {
  const { ask, garden } = controls;
  const { colors } = useTheme();
  const end = Date.parse(egg.hatchAt ?? '');
  const now = useServerTime(offset);
  const ready = egg.status === 'ready';
  const waiting = !Number.isFinite(end) || now >= end;
  const name = egg.design.species.name;
  return (
    <>
      <Stage
        art={eggArt(egg)}
        caption={ready ? 'Sẵn sàng nở' : 'Đang ấp'}
        tag={
          <View style={[ui.line, { gap: 4 }]}>
            {egg.design.tier === 'shiny' && (
              <Label color={colors.rankGold} size={15}>
                ✦
              </Label>
            )}
            <Label bold size={13}>
              {tierName[egg.design.tier]}
            </Label>
          </View>
        }
        warm={egg.design.tier === 'shiny'}
      />
      <View style={ui.spread}>
        <Label bold size={19}>
          Trứng {name}
        </Label>
        <View style={[ui.line, { gap: 6 }]}>
          <StudyIcon name="clock" size={20} />
          <Label bold size={17}>
            {ready
              ? 'Đã ấp xong'
              : waiting
                ? 'Đang cập nhật'
                : timeLeft(end - now)}
          </Label>
        </View>
      </View>
      <Meter
        fraction={
          ready ? 1 : 1 - (end - now) / (egg.design.hours * hour * second)
        }
        percent
      />
      <Action
        disabled={!ready}
        onPress={() => {
          ask(
            { id: egg.id, type: 'hatch' },
            'Mở trứng ' + name + '?',
            garden.companions.length > 0
              ? 'Linh thú mới sẽ vào bộ sưu tập.'
              : 'Linh thú đầu tiên sẽ tự động đồng hành cùng bạn.',
            'Mở trứng',
          );
        }}
        title={ready ? 'Mở trứng' : 'Đang ấp trứng'}
      />
    </>
  );
}

function Skill({
  catalog,
  now,
  pet,
}: {
  readonly catalog: Catalog;
  readonly now: number;
  readonly pet: Pet;
}) {
  const { colors } = useTheme();
  const ready = pet.skill.readyAt ? Date.parse(pet.skill.readyAt) : 0;
  return (
    <Panel tint={colors.primaryLight}>
      <Detail
        detail={describeSkill(pet, catalog)}
        icon={
          pet.design.species.skill === 'streak'
            ? 'shield'
            : pet.design.species.skill === 'exam'
              ? 'mockExam'
              : 'bolt'
        }
        title={skillName[pet.design.species.skill]}
      />
      {pet.active ? (
        pet.tier !== 'baby' &&
        ['discount', 'exam'].includes(pet.design.species.skill) && (
          <Label bold color={ready > now ? colors.warningText : colors.success}>
            {ready > now
              ? 'Hồi lúc ' +
                new Date(ready).toLocaleString('vi-VN', {
                  timeZone: 'Asia/Ho_Chi_Minh',
                }) +
                ' (giờ Việt Nam)'
              : 'Kỹ năng sẵn sàng'}
          </Label>
        )
      ) : (
        <Label size={13}>Chọn làm bạn đồng hành để dùng kỹ năng.</Label>
      )}
    </Panel>
  );
}

function SkillGuide({ catalog, go }: Controls) {
  const { colors } = useTheme();
  return (
    <Panel>
      <Label bold size={18}>
        Kỹ năng đồng hành
      </Label>
      <View style={ui.grid}>
        {catalog.species.map((item) => (
          <View
            key={item.code}
            style={{
              alignItems: 'center',
              backgroundColor: colors.white,
              borderColor: colors.blueBorder,
              borderRadius: 16,
              borderWidth: 1,
              flexBasis: '46%',
              flexGrow: 1,
              paddingBottom: 7,
              paddingHorizontal: 4,
            }}
          >
            <SpiritArtwork art={speciesArt(item, 'baby')} size={80} />
            <Label bold center size={15}>
              {item.name}
            </Label>
            <Label center size={13}>
              {skillName[item.skill]}
            </Label>
          </View>
        ))}
      </View>
      <Action
        onPress={() => {
          go('wallet');
        }}
        outline
        title="Cách nhận Linh Thạch"
      />
    </Panel>
  );
}

function timeLeft(milliseconds: number) {
  const total = Math.ceil(Math.max(0, milliseconds) / second);
  const parts = [
    Math.floor(total / hour),
    Math.floor((total % hour) / minute),
    total % minute,
  ];
  return parts.map((n) => String(n).padStart(2, '0')).join(':');
}
