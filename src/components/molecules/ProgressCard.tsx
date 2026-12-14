import React from 'react';
import {
  Text,
  TouchableOpacity,
  TouchableOpacityProps,
  View,
} from 'react-native';

import { useTheme } from '@/theme';
import { config } from '@/theme/_config';

export type ProgressCardVariant =
  'flashcards' | 'listening' | 'reading' | 'writing';

type ProgressCardProps = (
  | { readonly progress: number; readonly subtitle?: never }
  | { readonly progress?: never; readonly subtitle: string }
) & {
  readonly title: string;
  readonly variant: ProgressCardVariant;
} & TouchableOpacityProps;

const subtitleColors = {
  flashcards: { bg: '#EAD1F9', title: '#7B61FF' },
  listening: { bg: '#bdf2d0', title: '#4CAF50' },
  reading: { bg: '#c5f1ef', title: '#00B4D8' },
  writing: { bg: '#ffdae9', title: '#FF4081' },
};

const variantConfig = {
  flashcards: { bg: '#ffdae9', progress: '#F06292' },
  listening: { bg: '#bdf2d0', progress: '#4CAF50' },
  reading: { bg: '#c5f1ef', progress: '#33c9fc' },
  writing: { bg: '#EAD1F9', progress: config.colors.primary }, // Light purple
};

const barSize = { height: 120, margin: 16, width: 160 };
const tracingSize = { height: 140, margin: 8, width: 140 };
const ProgressCard = ({
  progress,
  style,
  subtitle,
  title,
  variant,
  ...props
}: ProgressCardProps) => {
  const { fonts, layout } = useTheme();
  const colors = variantConfig[variant];
  const size = subtitle == undefined ? barSize : tracingSize;
  const tracing = subtitleColors[variant];

  // Ensure progress is between 0 and 100
  const clampedProgress = Math.min(Math.max(progress ?? 0, 0), 100);

  return (
    <TouchableOpacity
      style={[
        layout.itemsCenter,
        layout.justifyCenter,
        {
          backgroundColor: subtitle == undefined ? colors.bg : tracing.bg,
          borderRadius: 12,
          elevation: 2,
          height: size.height,
          paddingHorizontal: 16,
          paddingVertical: 24,
          shadowColor: '#000',
          shadowOffset: { height: 2, width: 0 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          width: size.width,
        },
        style,
      ]}
      {...props}
    >
      <Text
        style={[
          fonts.bold,
          {
            color: subtitle == undefined ? '#000000' : tracing.title,
            fontSize: 20,
            marginBottom: size.margin,
            textTransform: subtitle == undefined ? 'none' : 'capitalize',
          },
        ]}
      >
        {title}
      </Text>

      {subtitle == undefined ? (
        <View
          style={{
            backgroundColor: 'transparent',
            borderColor: '#9E9E9E',
            borderRadius: 6,
            borderWidth: 1,
            height: 12,
            overflow: 'hidden',
            padding: 1, // To give a small gap inside the border
            width: '80%',
          }}
        >
          {/* Progress Bar Fill */}
          <View
            style={{
              backgroundColor: colors.progress,
              borderRadius: 4,
              height: '100%',
              width: `${clampedProgress}%`,
            }}
          />
        </View>
      ) : (
        <Text style={{ color: '#757575', fontSize: 14, textAlign: 'center' }}>
          {subtitle}
        </Text>
      )}
    </TouchableOpacity>
  );
};

export default ProgressCard;
