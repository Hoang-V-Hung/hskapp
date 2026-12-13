import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { StudyGradient, useStudyLayout } from './LearningUI';

const skillTabFlex = 1.13;

type Props = {
  readonly onChange: (index: number) => void;
  readonly options: string[];
  readonly selectedIndex: number;
};

export function EducationSegment({ onChange, options, selectedIndex }: Props) {
  const { backgrounds, fonts, layout } = useTheme();
  const { compact, tall } = useStudyLayout();
  return (
    <View
      style={[
        layout.row,
        backgrounds.studyTrack,
        { borderRadius: 28, marginHorizontal: 16, padding: 1 },
      ]}
    >
      {options.map((option, index) => {
        const selected = selectedIndex === index;
        return (
          <TouchableOpacity
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={option}
            onPress={() => {
              onChange(index);
            }}
            style={[
              { flex: index === 0 ? skillTabFlex : 1 },
              layout.itemsCenter,
              layout.justifyCenter,
              selected && backgrounds.studyBlue,
              {
                borderRadius: 24,
                minHeight: 37,
                overflow: 'hidden',
              },
              tall && { minHeight: 44 },
            ]}
          >
            {selected ? <StudyGradient /> : undefined}
            <Text
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              numberOfLines={1}
              style={[
                fonts.weight_700,
                { paddingHorizontal: 4 },
                fonts.size_16,
                tall && { fontSize: 17 },
                compact && { fontSize: 14 },
                selected ? fonts.white : fonts.inkMuted,
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
