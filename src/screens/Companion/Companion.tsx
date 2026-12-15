import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';

import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useScreenBackHandler } from '@/navigation/useScreenBackHandler';
import { useTheme } from '@/theme';

import { SpiritStoneIcon } from '@/components/atoms/SpiritStoneIcon';
import { ScreenHeader } from '@/components/molecules/ScreenHeader';
import { SafeScreen } from '@/components/templates';

import {
  type Art,
  type Catalog,
  eggArt,
  formatLT,
  type Garden,
  petArt,
  tierName,
} from '@/services/companions';

import { Care, Incubation } from './Care';
import { Action, Label, Panel, Tabs, ui, Wallet } from './Controls';
import { GardenConfirmation } from './GardenConfirmation';
import { PetTouchContext } from './PetReaction';
import { FoodArt, Foods, Shop, Wardrobe } from './Shop';
import {
  GardenPlayback,
  SpiritArtwork,
  Stage,
  useArtPlayback,
} from './SpiritArt';
import {
  type Controls,
  type Page,
  type Receipt,
  useGarden,
  usePetCatalog,
} from './useGarden';
import { WalletInfo } from './WalletInfo';

const tabs = [
  ['care', 'Đồng hành'],
  ['eggs', 'Kho trứng'],
  ['shop', 'Cửa hàng'],
] as const;
const labels: Partial<Record<Page, string>> = {
  feed: 'Cho ăn',
  skins: 'Trang phục',
  wallet: 'Linh Thạch',
};
export default function Companion({
  navigation,
  route,
}: RootScreenProps<Paths.Companion>) {
  const {
    back: onBack,
    busy,
    clearError,
    confirm,
    controls,
    error,
    go,
    loading,
    offline,
    offset,
    page,
    progress,
    prompt,
    receipt,
    reload,
    stale,
  } = useGarden(route.params?.page);
  const { colors } = useTheme();
  const scroll = useRef<ScrollView>(null);
  const title = labels[page];
  const { width } = useWindowDimensions();
  const compactTitle = 19,
    compactWidth = 360,
    standardTitle = 23;
  const gardenTitle = 'Vườn linh thú';
  const shop = page === 'shop' || page === 'food' || page === 'gacha';
  const playback = useArtPlayback();
  const [petting, setPetting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [eggCode, setEggCode] = useState<string>();
  useScreenBackHandler(onBack);
  useEffect(() => {
    scroll.current?.scrollTo({ animated: false, y: 0 });
  }, [page, receipt, error]);
  const blocked = offline || stale || busy;
  return (
    <SafeScreen style={{ backgroundColor: colors.white }}>
      <ScreenHeader
        onBack={() => {
          if (!onBack()) navigation.goBack();
        }}
        rightElement={
          controls && page !== 'wallet' ? (
            <Wallet
              amount={receipt?.result.balance ?? controls.garden.balance}
              onPress={() => {
                go('wallet');
              }}
            />
          ) : undefined
        }
        style={{
          alignSelf: 'center',
          maxWidth: 550,
          paddingBottom: 6,
          paddingHorizontal: 14,
          width: '100%',
        }}
        title={receipt ? 'Linh thú' : (title ?? gardenTitle)}
        titleColor={colors.inkNavy}
        titleNumberOfLines={2}
        titleStyle={{
          fontSize: width < compactWidth ? compactTitle : standardTitle,
          fontWeight: '900',
          letterSpacing: -0.45,
        }}
      />
      <ScrollView
        contentContainerStyle={{
          alignSelf: 'center',
          gap: 9,
          maxWidth: 550,
          paddingBottom: 34,
          paddingHorizontal: 13,
          paddingTop: 4,
          width: '100%',
        }}
        ref={scroll}
        refreshControl={
          <RefreshControl
            enabled={!petting}
            onRefresh={() => {
              setRefreshing(true);
              void reload().finally(() => {
                setRefreshing(false);
              });
            }}
            refreshing={refreshing}
          />
        }
        scrollEnabled={!petting}
        showsVerticalScrollIndicator={false}
        testID="garden-scroll"
      >
        {controls ? (
          <GardenPlayback.Provider value={playback}>
            <PetTouchContext.Provider value={setPetting}>
              {!title && !receipt && (
                <Tabs
                  onSelect={go}
                  value={shop ? 'shop' : page === 'eggs' ? 'eggs' : 'care'}
                  values={tabs}
                />
              )}
              {offline || stale ? (
                <Panel tint={colors.warningBackground}>
                  <Label color={colors.warningText}>
                    Dữ liệu chưa đồng bộ. Kết nối lại trước khi thực hiện giao
                    dịch.
                  </Label>
                  <Action
                    onPress={() => {
                      void reload();
                    }}
                    outline
                    title="Thử lại"
                  />
                </Panel>
              ) : undefined}
              {!!error && (
                <Panel tint={colors.redTint}>
                  <Label color={colors.red500}>{error}</Label>
                  <Action
                    onPress={() => {
                      clearError();
                    }}
                    outline
                    small
                    title="Đóng"
                  />
                </Panel>
              )}
              <View pointerEvents={blocked ? 'none' : 'auto'} style={ui.stack}>
                {receipt ? (
                  <ReceiptView controls={controls} receipt={receipt} />
                ) : page === 'care' ? (
                  <Care
                    {...controls}
                    onStudy={() => {
                      navigation.popTo(Paths.MainTabs, {
                        params: { targetView: 'skills', timestamp: Date.now() },
                        screen: Paths.Learn,
                      });
                    }}
                  />
                ) : page === 'wallet' ? (
                  <WalletInfo {...controls} />
                ) : page === 'skins' ? (
                  <Wardrobe {...controls} />
                ) : page === 'eggs' ? (
                  <Incubation controls={controls} offset={offset} />
                ) : page === 'feed' ? (
                  <Foods {...controls} />
                ) : (
                  <Shop
                    controls={controls}
                    eggCode={eggCode}
                    onEggChange={setEggCode}
                    section={page === 'shop' ? 'eggs' : page}
                  />
                )}
              </View>
            </PetTouchContext.Provider>
          </GardenPlayback.Provider>
        ) : loading && !offline ? (
          <ActivityIndicator
            accessibilityLabel="Đang mở vườn linh thú"
            color={colors.primary}
          />
        ) : (
          <Panel>
            <Label bold size={17}>
              {offline ? 'Đang ngoại tuyến' : 'Chưa tải được vườn linh thú'}
            </Label>
            <Label>
              Kết nối lại để xem linh thú, kho trứng và cửa hàng của bạn.
            </Label>
            <Action
              onPress={() => {
                void reload();
              }}
              title="Tải lại"
            />
          </Panel>
        )}
      </ScrollView>
      {busy ? (
        <View
          style={{
            backgroundColor: colors.popupShade,
            bottom: 0,
            justifyContent: 'center',
            left: 0,
            position: 'absolute',
            right: 0,
            top: 0,
          }}
        >
          <View
            style={{
              alignItems: 'center',
              alignSelf: 'center',
              backgroundColor: colors.dialogBackground,
              borderRadius: 16,
              gap: 10,
              padding: 16,
            }}
          >
            <ActivityIndicator
              accessibilityLabel={progress || 'Đang đồng bộ'}
              color={colors.primaryAction}
              size="large"
            />
            {!!progress && <Label bold>{progress}</Label>}
          </View>
        </View>
      ) : undefined}
      {prompt ? (
        <GardenConfirmation
          key={prompt.requestId}
          onClose={onBack}
          onConfirm={(quantity) => {
            void confirm(quantity);
          }}
          prompt={prompt}
        />
      ) : undefined}
    </SafeScreen>
  );
}

const pressedOpacity = 0.75;
export function PetEntry({
  data = undefined,
  open,
}: {
  readonly data?: Garden;
  readonly open: () => void;
}) {
  const { colors } = useTheme();
  const pet =
    data?.companions.find((item) => item.active) ?? data?.companions.at(0);
  const egg =
    data?.eggs.find((item) => item.status !== 'stored') ?? data?.eggs[0];
  const hint =
    egg?.status === 'ready'
      ? 'Có trứng sẵn sàng nở'
      : pet
        ? `${pet.design.species.name} · Cấp ${pet.level}`
        : egg
          ? egg.status === 'stored'
            ? 'Có trứng chờ ấp'
            : 'Đang ấp trứng'
          : 'Khám phá vườn linh thú';
  return (
    <Pressable
      accessibilityLabel={'Linh thú, ' + hint}
      accessibilityRole="button"
      onPress={open}
      style={({ pressed }) => [
        ui.line,
        {
          backgroundColor: colors.blueTint,
          borderColor: colors.blueBorder,
          borderRadius: 18,
          borderWidth: 1,
          opacity: pressed ? pressedOpacity : 1,
          paddingHorizontal: 12,
          paddingVertical: 6,
        },
      ]}
    >
      {pet && data ? (
        <EntryArtwork item={pet} version={data.catalogVersion} />
      ) : (
        <SpiritStoneIcon size={44} />
      )}
      <View style={ui.fill}>
        <Label bold size={17}>
          Linh thú
        </Label>
        <Label size={13}>{hint}</Label>
      </View>
      <Label bold color={colors.blueAccent}>
        {data ? formatLT(data.balance) : 'Khám phá'}
      </Label>
    </Pressable>
  );
}
function EntryArtwork({
  item,
  version,
}: {
  readonly item: Garden['companions'][number];
  readonly version: number;
}) {
  const { data: catalog } = usePetCatalog(version, false);
  const animate = useArtPlayback();
  return (
    <SpiritArtwork animate={animate} art={petArt(item, catalog)} size={62} />
  );
}

function ReceiptView({
  controls,
  receipt,
}: {
  readonly controls: Controls;
  readonly receipt: Receipt;
}) {
  const { art, button, detail, next, payment, title } = rewardView(
    receipt,
    controls.catalog,
  );
  const code =
    receipt.command.type === 'feed' ? receipt.command.code : undefined;
  const meal = controls.catalog.foods.find((item) => item.code === code);
  const food =
    receipt.result.kind === 'food' || receipt.result.group === 'food'
      ? controls.catalog.foods.find((item) => item.code === receipt.result.code)
      : undefined;
  return (
    <>
      {food ? (
        <Stage art={{ key: food.code }} event={receipt} warm>
          <FoodArt food={food} size={135} />
        </Stage>
      ) : art ? (
        <Stage
          art={art}
          event={receipt}
          feeding={meal ? <FoodArt food={meal} size={76} /> : undefined}
          warm
        />
      ) : undefined}
      <Panel>
        <Label bold center size={23}>
          {title}
        </Label>
        <Label center size={16}>
          {detail}
        </Label>
        {meal && receipt.result.left !== undefined ? (
          <Label center>
            Còn {receipt.result.left} phần {meal.name.toLocaleLowerCase('vi')}{' '}
            trong kho.
          </Label>
        ) : undefined}
        {receipt.result.guaranteed ? (
          <Label center>Đã nhận phần thưởng bảo đảm.</Label>
        ) : undefined}
        {!!payment && <Label center>{payment}</Label>}
        <Action
          onPress={() => {
            controls.go(next);
          }}
          title={button}
        />
        {receipt.command.type === 'spin' && (
          <Action
            onPress={() => {
              controls.go('gacha');
            }}
            outline
            title="Về Gacha"
          />
        )}
      </Panel>
    </>
  );
}

function rewardView(receipt: Receipt, catalog: Catalog) {
  const { command, previous, result } = receipt;
  const { code, companion, discount, egg, kind, paid, quantity } = result;
  const product = (kind === 'skin' ? catalog.skins : catalog.foods).find(
    (item) => item.code === code,
  );
  let button = 'Về đồng hành',
    detail = '',
    next: Page = 'care',
    title = 'Giao dịch thành công';
  let art: Art | undefined;
  if (companion) {
    art = petArt(companion, catalog);
    const name = companion.design.species.name;
    if (command.type === 'feed' && previous?.id === companion.id) {
      title =
        previous.tier === companion.tier
          ? previous.level < companion.level
            ? `Lên cấp ${companion.level}!`
            : 'Đã cho ăn'
          : 'Tiến hóa · ' + tierName[companion.tier];
      detail = `${name} · Cấp ${companion.level} · ${companion.exp} EXP`;
    } else if (command.type === 'feed') {
      title = 'Đã cho ăn';
      detail = `${name} · Cấp ${companion.level} · ${companion.exp} EXP`;
    } else if (command.type === 'hatch') {
      title = 'Chào mừng ' + name + '!';
      detail = companion.active
        ? 'Bạn đã có linh thú đồng hành đầu tiên.'
        : 'Linh thú mới đã vào bộ sưu tập.';
    } else {
      title =
        command.type === 'equip' ? 'Đã thay trang phục' : 'Bạn đồng hành mới';
      detail = `${name} · Cấp ${companion.level}`;
    }
  } else if (egg) {
    art = eggArt(egg);
    title =
      command.type === 'incubate'
        ? 'Đã bắt đầu ấp'
        : command.type === 'spin'
          ? 'Nhận trứng ' + tierName[egg.design.tier]
          : quantity && quantity > 1
            ? `${quantity} trứng đã vào kho`
            : 'Trứng đã vào kho';
    detail = `${egg.design.species.name} · ${tierName[egg.design.tier]} · ${egg.design.hours} giờ ấp`;
    next = 'eggs';
    button = 'Mở kho trứng';
  } else if (command.type === 'remove') {
    title = 'Đã xóa linh thú';
    detail = 'Bộ sưu tập đã được cập nhật.';
  } else {
    const skin = command.type === 'buy' && command.kind === 'skin';
    title = skin ? 'Đã mua trang phục' : 'Đã nhận thức ăn';
    detail =
      (product?.name ?? code ?? '') +
      (quantity === undefined ? '' : ' × ' + String(quantity));
    next = skin ? 'skins' : 'food';
    button = skin ? 'Mở trang phục' : 'Xem thức ăn';
    if (product?.image) art = { image: product.image, key: product.code };
  }
  return {
    art,
    button,
    detail,
    next,
    payment:
      paid === undefined
        ? undefined
        : 'Đã trả ' +
          formatLT(paid) +
          (discount ? ' · Tiết kiệm ' + formatLT(discount) : ''),
    title,
  };
}
