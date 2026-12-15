import type { ReactNode } from 'react';

import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';
import incubator from '@/theme/assets/images/companions/incubator.png';
import lagoon from '@/theme/assets/images/companions/lagoon.webp';

import { SpiritStoneIcon } from '@/components/atoms/SpiritStoneIcon';
import { StudyIcon } from '@/components/atoms/StudyIcon';

import { type Catalog, speciesArt } from '@/services/companions';

import { LearningArt } from '../Education/components/LearningArt';
import { Action, Label, ui } from './Controls';
import { SpiritArtwork } from './SpiritArt';

export function FirstCompanionGuide({
  catalog,
  onShop,
  onStudy,
}: {
  readonly catalog: Catalog;
  readonly onShop: () => void;
  readonly onStudy: () => void;
}) {
  const { colors } = useTheme();
  const starter = catalog.eggs.find((item) => item.code === catalog.starterEgg);
  const species = starter
    ? catalog.species.find((item) => item.code === starter.species)
    : catalog.species.at(0);
  return (
    <View
      style={[
        styles.guide,
        { backgroundColor: colors.white, borderColor: colors.blueBorder },
      ]}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Image
          accessible={false}
          fadeDuration={0}
          resizeMode="cover"
          source={lagoon}
          style={{ height: '100%', width: '100%' }}
        />
        <Svg height="100%" style={StyleSheet.absoluteFill} width="100%">
          <Defs>
            <LinearGradient id="guideFade" x1="0%" x2="100%" y1="0%" y2="0%">
              <Stop offset="0%" stopColor={colors.white} stopOpacity="0.26" />
              <Stop offset="31%" stopColor={colors.white} stopOpacity="0.91" />
              <Stop offset="100%" stopColor={colors.white} stopOpacity="0.8" />
            </LinearGradient>
          </Defs>
          <Rect fill="url(#guideFade)" height="100%" width="100%" />
        </Svg>
      </View>
      <Label bold center size={20}>
        Cách nhận linh thú đầu tiên
      </Label>
      {starter ? (
        <GuideStep
          detail="Luyện nghe, nói, đọc hoặc viết để nhận trứng miễn phí một lần cho mỗi tài khoản."
          title="1. Học đủ 5 phút trong ngày"
        >
          <LearningArt art="reading" style={{ width: 72 }} />
        </GuideStep>
      ) : (
        <GuideStep
          detail="Xem thử từng linh thú rồi dùng Linh Thạch để mua trứng bạn thích."
          title="1. Chọn trứng ở Cửa hàng"
        >
          <SpiritStoneIcon size={56} />
        </GuideStep>
      )}
      <GuideStep
        detail={
          starter && species
            ? 'Chọn trứng ' + species.name + ' rồi nhấn “Ấp trứng”.'
            : 'Chọn trứng trong kho rồi nhấn “Ấp trứng”.'
        }
        title="2. Mở Kho trứng"
      >
        <Image
          accessible={false}
          resizeMode="contain"
          source={incubator}
          style={{ height: 68, width: 68 }}
        />
      </GuideStep>
      <GuideStep
        detail={
          starter
            ? `Sau ${starter.hours} giờ ấp, quay lại Đồng hành và chạm vào trứng để bé nở.`
            : 'Khi ấp xong, quay lại Đồng hành và chạm vào trứng để bé nở.'
        }
        title="3. Đón linh thú"
      >
        {species ? (
          <SpiritArtwork art={speciesArt(species, 'baby')} size={76} />
        ) : (
          <StudyIcon name="paw" size={38} />
        )}
      </GuideStep>
      <Action
        onPress={starter ? onStudy : onShop}
        title={starter ? 'Bắt đầu học' : 'Khám phá cửa hàng'}
      />
    </View>
  );
}

function GuideStep({
  children,
  detail,
  title,
}: {
  readonly children: ReactNode;
  readonly detail: string;
  readonly title: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={ui.line}>
      <View style={styles.illustration}>{children}</View>
      <View style={[ui.fill, { gap: 3 }]}>
        <Label bold color={colors.primaryAction} size={16}>
          {title}
        </Label>
        <Label size={14}>{detail}</Label>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  guide: {
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    overflow: 'hidden',
    paddingBottom: 12,
    paddingHorizontal: 12,
    paddingTop: 16,
  },
  illustration: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 68,
    width: 76,
  },
});
