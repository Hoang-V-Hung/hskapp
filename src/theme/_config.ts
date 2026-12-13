import { DarkTheme, DefaultTheme } from '@react-navigation/native';

import type { ThemeConfiguration } from '@/theme/types/config';

export const enum Variant {
  DARK = 'dark',
}

const baseColorsLight = {
  accentCyan: '#33C9FC',
  accentGreen: '#BDF2D0',
  accentLightCyan: '#C5F1EF',
  accentPink: '#FFDAE9',
  fieldBorder: '#C5D2E6',
  inactiveDot: '#D3D8E1',
  ink: '#080B12',
  inkMuted: '#454C5D',
  inkNavy: '#091631',
  outline: '#9CAAC3',
  primary: '#0787E5',
  primaryAction: '#203F80',
  primaryLight: '#EFF4FA',
  text: '#6E6E70',
  white: '#FFFFFF',

  // --- Màu mặc định của Boilerplate (giữ lại để tránh lỗi) ---
  gray100: '#DFDFDF',
  gray200: '#A1A1A1',
  gray400: '#4D4D4D',
  gray50: '#EFEFEF',
  gray800: '#303030',
  purple100: '#E1E1EF',
  purple50: '#1B1A23',
  purple500: '#44427D',
  red500: '#C13333',
  skeleton: '#A1A1A1',
} as const;

const baseColorsDark = {
  ...baseColorsLight,
  secondary: '#1A1A1A',
  text: baseColorsLight.white,

  // --- Màu mặc định của Boilerplate (giữ lại để tránh lỗi) ---
  gray100: '#000000',
  gray200: '#BABABA',
  gray400: '#969696',
  gray800: '#E0E0E0',
  purple100: '#252732',
  purple50: '#1B1A23',
  purple500: '#A6A4F0',
  skeleton: '#303030',
} as const;

const colorsLight = {
  ...baseColorsLight,
  accentLightBlue: baseColorsLight.primaryLight,
  dialogAction: baseColorsLight.primary,
  dialogBackground: baseColorsLight.white,
  dialogBorder: baseColorsLight.gray100,
  dialogText: '#1F3E5B',
  mediaBackground: '#000000',
  onAccent: baseColorsLight.gray800,
  onPrimary: baseColorsLight.white,
  secondary: baseColorsLight.primaryLight,
  success: '#047857',
  surface: baseColorsLight.white,
  warningBackground: '#FFFBEB',
  warningText: '#B45309',
} as const;

const colorsDark = {
  ...colorsLight,
  ...baseColorsDark,
  surface: baseColorsDark.secondary,
} as const;

const sizes = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80] as const;

export const config = {
  backgrounds: colorsLight,
  borders: {
    colors: colorsLight,
    radius: [4, 16],
    widths: [1, 2],
  },
  colors: colorsLight,
  fonts: {
    colors: colorsLight,
    sizes,
  },
  gutters: sizes,
  navigationColors: {
    ...DefaultTheme.colors,
    background: colorsLight.surface,
    card: colorsLight.surface,
    primary: colorsLight.primary,
  },
  variants: {
    dark: {
      backgrounds: colorsDark,
      borders: {
        colors: colorsDark,
      },
      colors: colorsDark,
      fonts: {
        colors: colorsDark,
      },
      navigationColors: {
        ...DarkTheme.colors,
        background: colorsDark.purple50,
        card: colorsDark.purple50,
        primary: colorsDark.primary,
      },
    },
  },
} as const satisfies ThemeConfiguration;
