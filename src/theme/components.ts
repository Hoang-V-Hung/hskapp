import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import type { ComponentTheme } from '@/theme/types/theme';

type AllStyle = {} & Record<string, ImageStyle | TextStyle | ViewStyle>;

const generateComponentStyles = ({
  backgrounds,
  colors,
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
    sectionPanel: {
      ...backgrounds.white,
      borderColor: colors.panelBorder,
      borderRadius: 16,
      borderWidth: 1,
      elevation: 2,
      shadowColor: colors.primaryAction,
      shadowOffset: { height: 3, width: 0 },
      shadowOpacity: 0.07,
      shadowRadius: 7,
    },
    sectionTitle: {
      ...fonts.inkNavy,
      ...fonts.weight_800,
      fontSize: 17,
      includeFontPadding: false,
      letterSpacing: -0.35,
      lineHeight: 22,
    },
    statisticsPanel: {
      elevation: 1,
      shadowOffset: { height: 2, width: 0 },
      shadowOpacity: 0.045,
      shadowRadius: 5,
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
