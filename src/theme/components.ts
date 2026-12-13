import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import type { ComponentTheme } from '@/theme/types/theme';

type AllStyle = {} & Record<string, ImageStyle | TextStyle | ViewStyle>;

const generateComponentStyles = ({
  backgrounds,
  fonts,
  layout,
}: ComponentTheme) => {
  return {
    authLink: {
      ...fonts.primaryAction,
      ...fonts.size_16,
      ...fonts.weight_700,
    },
    buttonCircle: {
      ...layout.justifyCenter,
      ...layout.itemsCenter,
      ...backgrounds.purple100,
      ...fonts.gray400,
      borderRadius: 35,
      height: 64,
      width: 64,
    },
    circle250: {
      borderRadius: 140,
      height: 250,
      width: 250,
    },
    surveyAction: {
      ...fonts.size_16,
      ...fonts.weight_600,
      includeFontPadding: false,
      lineHeight: 22,
    },
  } as const satisfies AllStyle;
};

export default generateComponentStyles;
