import type { SkillType } from '../../types';

import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { StudyGradient, useStudyLayout } from '../../components/LearningUI';
import { SkillArtwork } from './SkillArtwork';

export const skillInfo = {
  DOC: {
    banner: 'reading',
    end: 'studyLavender',
    icon: 'book',
    label: 'Đọc',
    start: 'violetLight',
  },
  NGHE: {
    banner: 'listening',
    end: 'studyIce',
    icon: 'headphones',
    label: 'Nghe',
    start: 'blueTint',
  },
  NOI: {
    banner: 'speaking',
    end: 'studyMint',
    icon: 'mic',
    label: 'Nói',
    start: 'studySeafoam',
  },
  VIET: {
    banner: 'writing',
    end: 'studyPeach',
    icon: 'pen',
    label: 'Viết',
    start: 'studyCoral',
  },
} as const;

type Props = {
  readonly isSelected: boolean;
  readonly onPress: () => void;
  readonly skillId: SkillType;
};

const radius = 18;
const labelHeight = { regular: 33, tall: 39 };

export function SkillBoxCard({ isSelected, onPress, skillId }: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const { compact, tall } = useStudyLayout();
  const { end, label, start } = skillInfo[skillId];
  const height = tall ? labelHeight.tall : labelHeight.regular;
  return (
    <TouchableOpacity
      accessibilityLabel={`Kỹ năng ${label}`}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      activeOpacity={0.88}
      onPress={onPress}
      style={[
        layout.flex_1,
        layout.justifyEnd,
        backgrounds[start],
        {
          borderRadius: radius,
          overflow: 'hidden',
        },
      ]}
    >
      <StudyGradient end={colors[end]} start={colors[start]} />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderBottomLeftRadius: radius,
            borderBottomRightRadius: radius,
            bottom: height,
            overflow: 'hidden',
          },
        ]}
      >
        <SkillArtwork skillId={skillId} />
      </View>
      <View
        style={[
          backgrounds.white,
          layout.justifyCenter,
          {
            borderRadius: 24,
            elevation: 2,
            margin: 6,
            minHeight: height,
            paddingHorizontal: 7,
            paddingVertical: 4,
            shadowColor: colors.primaryAction,
            shadowOffset: { height: 2, width: 0 },
            shadowOpacity: 0.08,
            shadowRadius: 5,
          },
          compact && { paddingHorizontal: 4 },
        ]}
      >
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.72}
          numberOfLines={1}
          style={[
            fonts.inkNavy,
            fonts.weight_900,
            fonts.alignCenter,
            { fontSize: 16, includeFontPadding: false, letterSpacing: -0.35 },
            tall && { fontSize: 17 },
            compact && { fontSize: 14 },
          ]}
        >
          Kỹ năng {label}
        </Text>
      </View>
      {isSelected ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              borderColor: colors.studyBlue,
              borderRadius: radius,
              borderWidth: 2,
            },
          ]}
        />
      ) : undefined}
    </TouchableOpacity>
  );
}
