import type { SkillType } from '../../types';
import type { ReactNode } from 'react';

import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

import { LearningArt } from '../../components/LearningArt';
import {
  LearningBackHeader,
  StudyGradient,
  useStudyLayout,
} from '../../components/LearningUI';
import { skillInfo } from './SkillBoxCard';

const disabledOpacity = 0.55;

type Props = {
  readonly children: ReactNode;
  readonly description: string;
  readonly disabled: boolean;
  readonly onBack: () => void;
  readonly onStart: () => void;
  readonly skill: SkillType;
};

export function PracticeSetup({
  children,
  description,
  disabled,
  onBack,
  onStart,
  skill,
}: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const { banner, icon, label } = skillInfo[skill];
  const name = label.toLowerCase();
  const { compact, tall } = useStudyLayout();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[layout.flex_1, backgrounds.studyPaper]}
    >
      <LearningBackHeader onBack={onBack} title={`Luyện tập kỹ năng ${name}`} />
      <ScrollView
        contentContainerStyle={{
          alignSelf: 'center',
          flexGrow: 1,
          maxWidth: 560,
          paddingBottom: 30,
          paddingHorizontal: 12,
          width: '100%',
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            backgrounds.studyDeep,
            { borderRadius: 15, overflow: 'hidden' },
          ]}
        >
          <StudyGradient banner />
          <LearningArt
            art={banner}
            style={{
              bottom: skill === 'DOC' || skill === 'VIET' ? '6%' : 0,
              maxWidth: 194,
              position: 'absolute',
              right: 0,
              width: '50%',
            }}
          />
          <View
            style={[
              {
                gap: 7,
                marginLeft: '5%',
                minHeight: 124,
                paddingBottom: 22,
                paddingTop: 15,
                width: '53%',
              },
              tall && { minHeight: 138, paddingTop: 22 },
            ]}
          >
            <Text
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              numberOfLines={1}
              style={[
                fonts.white,
                fonts.weight_900,
                {
                  fontSize: 25,
                  includeFontPadding: false,
                  letterSpacing: -0.55,
                },
                compact && { fontSize: 21 },
              ]}
            >
              Kỹ năng {name}
            </Text>
            <Text
              lineBreakStrategyIOS="standard"
              style={[
                fonts.white,
                { fontSize: 14, lineHeight: 19, width: '85%' },
              ]}
              textBreakStrategy="balanced"
            >
              {description}
            </Text>
          </View>
        </View>
        {children}
        <View style={{ flex: 1, minHeight: 28 }} />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onStart}
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyCenter,
            backgrounds.studyBlue,
            {
              borderRadius: 13,
              gap: 10,
              minHeight: 50,
              opacity: disabled ? disabledOpacity : 1,
              overflow: 'hidden',
              paddingVertical: 12,
            },
          ]}
        >
          <StudyGradient />
          <StudyIcon color={colors.white} name={icon} size={22} />
          <Text style={[fonts.white, fonts.weight_800, { fontSize: 18 }]}>
            Bắt đầu luyện {name}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
