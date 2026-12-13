import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { LearningArt } from '../../components/LearningArt';
import {
  SectionTitle,
  StudyGradient,
  useStudyLayout,
} from '../../components/LearningUI';

const aspect = { regular: 1.72, tall: 1.52 };
export function HskLevelGridView({
  onSelectLevel,
}: {
  readonly onSelectLevel: (level: number) => void;
}) {
  const { colors, fonts, layout } = useTheme();
  const { compact, tall } = useStudyLayout();
  const levels = [
    ['Sơ cấp', colors.studyBlue, colors.studySky],
    ['Sơ cấp', colors.greenTint, colors.studyMint],
    ['Trung cấp', colors.violetLight, colors.studyLilac],
    ['Trung cấp', colors.violetLight, colors.studyLilac],
    ['Cao cấp', colors.orangeLight, colors.studyPeach],
    ['Cao cấp', colors.orangeLight, colors.studyPeach],
  ];
  return (
    <View style={{ paddingHorizontal: 11 }}>
      <SectionTitle title="Chọn cấp độ HSK" />
      <View
        style={[layout.row, layout.wrap, layout.justifyBetween, { rowGap: 10 }]}
      >
        {levels.map(([label, start, end], index) => {
          const level = index + 1;
          return (
            <TouchableOpacity
              accessibilityLabel={`HSK ${level}, ${label}`}
              accessibilityRole="button"
              activeOpacity={0.86}
              key={level}
              onPress={() => {
                onSelectLevel(level);
              }}
              style={{
                aspectRatio: tall ? aspect.tall : aspect.regular,
                backgroundColor: start,
                borderRadius: 16,
                minHeight: 100,
                overflow: 'hidden',
                width: '48.6%',
              }}
            >
              <StudyGradient end={end} start={start} waves />
              <LearningArt
                art={level}
                style={{
                  bottom: -1,
                  position: 'absolute',
                  right: '-1%',
                  width: '51%',
                }}
              />
              <View
                style={[
                  layout.flex_1,
                  layout.justifyCenter,
                  { paddingLeft: '8%', paddingVertical: 6 },
                ]}
              >
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={[
                    fonts.weight_900,
                    index === 0 ? fonts.white : fonts.inkNavy,
                    {
                      fontSize: 24,
                      includeFontPadding: false,
                      letterSpacing: -0.6,
                      width: '47%',
                    },
                    compact && { fontSize: 21 },
                  ]}
                >
                  HSK {level}
                </Text>
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={[
                    fonts.weight_600,
                    index === 0 ? fonts.white : fonts.inkMuted,
                    { fontSize: 15, includeFontPadding: false, width: '47%' },
                    compact && { fontSize: 13, width: '48%' },
                  ]}
                >
                  {label}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
