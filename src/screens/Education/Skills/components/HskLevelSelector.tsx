import type { StyleProp, ViewStyle } from 'react-native';

import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { SectionTitle, StudyGradient } from '../../components/LearningUI';

export type HskLevelSelectorProps = {
  readonly containerStyle?: StyleProp<ViewStyle>;
  readonly levels?: number[];
  readonly onSelectHsk: (level: number) => void;
  readonly selectedHsk: number;
  readonly title?: string;
};

const defaultLevels = [1, 2, 3];

export function HskLevelSelector({
  containerStyle = undefined,
  levels = defaultLevels,
  onSelectHsk,
  selectedHsk,
  title = 'Chọn trình độ HSK',
}: HskLevelSelectorProps) {
  const { colors, fonts, layout } = useTheme();
  return (
    <View style={[{ marginBottom: 4 }, containerStyle]}>
      {title ? <SectionTitle compact title={title} /> : undefined}
      <View style={[layout.row, layout.wrap, { gap: 10 }]}>
        {levels.map((level) => {
          const selected = selectedHsk === level;
          return (
            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, selected }}
              key={level}
              onPress={() => {
                onSelectHsk(level);
              }}
              style={[
                layout.itemsCenter,
                layout.justifyCenter,
                {
                  backgroundColor: selected ? colors.studyBlue : colors.white,
                  borderColor: selected ? colors.studyBlue : colors.panelBorder,
                  borderRadius: 24,
                  borderWidth: 1,
                  elevation: 1,
                  minHeight: 38,
                  minWidth: 68,
                  overflow: 'hidden',
                  shadowColor: colors.inkNavy,
                  width: '26%',
                },
              ]}
            >
              {selected ? <StudyGradient /> : undefined}
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[
                  fonts.size_16,
                  fonts.weight_700,
                  selected ? fonts.white : fonts.inkNavy,
                ]}
              >
                HSK {level}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
export default HskLevelSelector;
