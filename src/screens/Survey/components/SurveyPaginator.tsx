import { View } from 'react-native';

import { useTheme } from '@/theme';

type SurveyPaginatorProps = {
  readonly currentStep: number;
  readonly totalSteps: number;
};

export function SurveyPaginator({
  currentStep,
  totalSteps,
}: SurveyPaginatorProps) {
  const { backgrounds, layout } = useTheme();
  return (
    <View
      accessibilityLabel={`Bước ${currentStep} trên ${totalSteps}`}
      accessible
      style={[layout.row, layout.justifyCenter, { gap: 10 }]}
    >
      {Array.from({ length: totalSteps }, (_, index) => (
        <View
          key={index}
          style={[
            index + 1 === currentStep
              ? backgrounds.primary
              : backgrounds.inactiveDot,
            { borderRadius: 5, height: 10, width: 10 },
          ]}
        />
      ))}
    </View>
  );
}
