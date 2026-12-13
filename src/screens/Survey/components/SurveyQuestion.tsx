import type { ImageSourcePropType } from 'react-native';

import {
  ActivityIndicator,
  Image,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useTheme } from '@/theme';

const sizes = {
  gapRatio: 0.032,
  gutterRatio: 0.06,
  imageGapRatio: 0.085,
  lineHeightRatio: 1.25,
  maxGap: 28,
  maxOptionText: 19,
  maxTitle: 24,
  minOptionHeight: 44,
  minOptionText: 15,
  minTitle: 16,
  optionHeightRatio: 0.11,
  optionsWidthRatio: 0.88,
  optionTextRatio: 0.046,
  shortTitleRatio: 0.05,
  titleHeightRatio: 2.5,
  titleInsetRatio: 0.035,
  titleRatio: 0.052,
};

export const levels = ['HSK 1', 'HSK 2', 'HSK 3'];

export type SurveyStepProps = {
  readonly disabled: boolean;
  readonly frameWidth: number;
  readonly imageHeight: number;
  readonly onNext: (answer: string) => void;
  readonly selected: string;
};

type QuestionProps = {
  readonly compactTitle?: boolean;
  readonly extra?: string;
  readonly image: ImageSourcePropType;
  readonly onExtra?: () => void;
  readonly options: string[];
  readonly title: string;
} & SurveyStepProps;

export function SurveyQuestion({
  compactTitle = false,
  disabled,
  extra = undefined,
  frameWidth,
  image,
  imageHeight,
  onExtra = undefined,
  onNext,
  options,
  selected,
  title,
}: QuestionProps) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const fontSize = Math.min(
    sizes.maxTitle,
    Math.max(
      sizes.minTitle,
      frameWidth * (compactTitle ? sizes.shortTitleRatio : sizes.titleRatio),
    ),
  );
  const optionSize = Math.max(
    sizes.minOptionText,
    Math.min(sizes.maxOptionText, frameWidth * sizes.optionTextRatio),
  );
  const gap = Math.round(frameWidth * sizes.gapRatio);
  const optionWidth = (frameWidth * sizes.optionsWidthRatio - gap * 2) / 3;
  const optionHeight = Math.max(
    sizes.minOptionHeight,
    frameWidth * sizes.optionHeightRatio,
  );
  const renderChoice = (option: string) => {
    const isExtra = option === extra;
    const active =
      selected === option ||
      Boolean(isExtra && onExtra && selected && !options.includes(selected));
    return (
      <TouchableOpacity
        accessibilityLabel={option}
        accessibilityRole="button"
        accessibilityState={{
          busy: disabled && active,
          disabled,
          selected: active,
        }}
        activeOpacity={0.65}
        disabled={disabled}
        key={option}
        onPress={
          isExtra && onExtra
            ? onExtra
            : () => {
                onNext(option);
              }
        }
        style={[
          layout.itemsCenter,
          layout.justifyCenter,
          active ? backgrounds.primaryAction : backgrounds.primaryLight,
          { borderRadius: 100, minHeight: optionHeight, paddingVertical: 8 },
          isExtra
            ? { maxWidth: '100%', minWidth: optionWidth, paddingHorizontal: 24 }
            : layout.flex_1,
        ]}
      >
        {disabled && active ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Text
            style={[
              fonts.alignCenter,
              fonts.weight_600,
              active ? fonts.onPrimary : fonts.inkNavy,
              { fontSize: optionSize },
            ]}
          >
            {option}
          </Text>
        )}
      </TouchableOpacity>
    );
  };
  return (
    <>
      <Image
        accessible={false}
        resizeMode="contain"
        source={image}
        style={[layout.fullWidth, { height: imageHeight }]}
      />
      <View style={{ flexGrow: 0.9, minHeight: 16 }} />
      <View
        style={[
          layout.justifyCenter,
          {
            minHeight: fontSize * sizes.titleHeightRatio,
            paddingHorizontal: frameWidth * sizes.titleInsetRatio,
          },
        ]}
      >
        <Text
          accessibilityLiveRegion="polite"
          accessibilityRole="header"
          style={[
            fonts.inkNavy,
            fonts.alignCenter,
            fonts.weight_800,
            {
              fontSize,
              includeFontPadding: false,
              letterSpacing: -0.4,
              lineHeight: fontSize * sizes.lineHeightRatio,
            },
          ]}
        >
          {title}
        </Text>
      </View>
      <View
        style={[
          layout.itemsCenter,
          {
            marginHorizontal: frameWidth * sizes.gutterRatio,
            marginTop: Math.min(
              sizes.maxGap,
              imageHeight * sizes.imageGapRatio,
            ),
            minHeight: 2 * optionHeight + gap,
            rowGap: gap,
          },
        ]}
      >
        <View style={[layout.row, layout.fullWidth, { gap }]}>
          {options.map((option) => renderChoice(option))}
        </View>
        {extra ? renderChoice(extra) : undefined}
      </View>
    </>
  );
}
