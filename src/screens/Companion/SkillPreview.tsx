import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useReducedMotion } from '@/navigation/useReducedMotion';
import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import { DialogFrame } from '@/components/molecules/DialogFrame';

import {
  type Catalog,
  type Form,
  formatLT,
  skillEffect,
  type Species,
  speciesArt,
  type Tier,
  tierName,
  tiers,
} from '@/services/companions';

import { Label, Tabs, ui } from './Controls';
import { PetTouchContext } from './PetReaction';
import { Stage } from './SpiritArt';

export function describeSkill(
  skill: Species['skill'],
  form: Form,
  catalog: Catalog,
) {
  if (form === 'baby') return 'Kỹ năng sẽ mở khi linh thú tiến hóa.';
  const value = skillEffect(skill, form, catalog);
  if (!Number.isFinite(value))
    return 'Chưa có thông tin kỹ năng cho biến thể này.';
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

const adultForms = tiers.map((tier) => [tier, tierName[tier]] as const);

export function SkillPreview({
  catalog,
  fixedTier = undefined,
  onClose,
  species,
}: {
  readonly catalog: Catalog;
  readonly fixedTier?: Tier;
  readonly onClose: () => void;
  readonly species: Species;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState<Tier>('common');
  const tier = fixedTier ?? selected;
  const [petting, setPetting] = useState(false);
  return (
    <DialogFrame
      animationType={reduced ? 'none' : 'fade'}
      onClose={onClose}
      panelStyle={{
        backgroundColor: colors.white,
        borderRadius: 22,
        maxHeight: '88%',
        maxWidth: 480,
        overflow: 'hidden',
        width: '92%',
      }}
      testID="skill-preview"
      visible
    >
      <View
        style={[
          ui.spread,
          { paddingBottom: 4, paddingLeft: 18, paddingRight: 6, paddingTop: 6 },
        ]}
      >
        <Label bold size={21}>
          {fixedTier
            ? species.name + ' · ' + tierName[fixedTier]
            : species.name + ' trưởng thành'}
        </Label>
        <Pressable
          accessibilityLabel="Đóng chi tiết kỹ năng"
          accessibilityRole="button"
          onPress={onClose}
          style={({ pressed }) => ({
            alignItems: 'center',
            backgroundColor: pressed ? colors.blueTint : colors.white,
            borderRadius: 22,
            height: 44,
            justifyContent: 'center',
            width: 44,
          })}
        >
          <StudyIcon color={colors.inkNavy} name="close" size={21} />
        </Pressable>
      </View>
      <ScrollView
        bounces={false}
        contentContainerStyle={{
          gap: 10,
          paddingBottom: 20,
          paddingHorizontal: 12,
        }}
        scrollEnabled={!petting}
      >
        {fixedTier ? undefined : (
          <Tabs onSelect={setSelected} value={tier} values={adultForms} />
        )}
        <PetTouchContext.Provider value={setPetting}>
          <Stage
            art={speciesArt(species, tier)}
            compact
            warm={tier === 'shiny'}
          />
        </PetTouchContext.Provider>
        <View style={{ paddingHorizontal: 6 }}>
          <Label center size={15}>
            {describeSkill(species.skill, tier, catalog)}
          </Label>
        </View>
      </ScrollView>
    </DialogFrame>
  );
}
