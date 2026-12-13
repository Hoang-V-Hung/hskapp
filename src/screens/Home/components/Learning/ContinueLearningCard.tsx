import { Text, TouchableOpacity, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

import { HomeIcon } from '../HomeIcon';
import { StudyBook } from './StudyBook';

type ContinueLearningCardProps = {
  readonly onContinue: () => void;
  readonly title: string;
};

export function ContinueLearningCard({
  onContinue,
  title,
}: ContinueLearningCardProps) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <TouchableOpacity
      accessibilityLabel={`Bắt đầu học, ${title}`}
      accessibilityRole="button"
      activeOpacity={0.9}
      onPress={onContinue}
      style={[
        backgrounds.primaryAction,
        {
          borderRadius: 16,
          overflow: 'hidden',
        },
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          layout.absolute,
          layout.left0,
          layout.right0,
          layout.bottom0,
          { top: 0 },
        ]}
      >
        <Svg
          height="100%"
          preserveAspectRatio="none"
          viewBox="0 0 370 130"
          width="100%"
        >
          <Defs>
            <LinearGradient id="hero" x1="25%" x2="88%" y1="0%" y2="100%">
              <Stop offset="0" stopColor={colors.primaryAction} />
              <Stop offset="1" stopColor={colors.heroBlue} />
            </LinearGradient>
          </Defs>
          <Rect fill="url(#hero)" height={130} width={370} />
          <Path d="M255 131C295 87 322 135 371 84V131Z" fill={colors.primary} />
          <Path
            d="M298 131C324 108 345 114 371 99V131Z"
            fill={colors.accentCyan}
            fillOpacity={0.35}
          />
        </Svg>
      </View>
      <View
        pointerEvents="none"
        style={[
          layout.absolute,
          { height: '67%', right: '3.5%', top: '13%', width: '32.5%' },
        ]}
      >
        <StudyBook />
      </View>
      <View
        style={{ gap: 8, marginLeft: '6%', paddingVertical: 13, width: '56%' }}
      >
        <Text
          style={[
            fonts.white,
            fonts.weight_800,
            {
              fontSize: 24,
              includeFontPadding: false,
              letterSpacing: -0.4,
              lineHeight: 29,
            },
          ]}
        >
          Tiếp tục học
        </Text>
        <View style={[layout.row, layout.itemsCenter, { gap: 10 }]}>
          <View
            style={[
              backgrounds.accentCyan,
              { borderRadius: 2, height: 18, width: 4 },
            ]}
          />
          <Text
            numberOfLines={2}
            style={[
              layout.flex_1,
              fonts.white,
              fonts.weight_500,
              { fontSize: 15, lineHeight: 20 },
            ]}
          >
            {title}
          </Text>
        </View>
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyCenter,
            backgrounds.white,
            {
              borderRadius: 14,
              gap: 8,
              marginTop: 2,
              minHeight: 39,
              paddingHorizontal: 6,
            },
          ]}
        >
          <HomeIcon color={colors.primaryAction} name="play" size={17} />
          <Text
            style={[
              fonts.primaryAction,
              fonts.weight_800,
              fonts.alignCenter,
              { flexShrink: 1, fontSize: 17 },
            ]}
          >
            Bắt đầu học
          </Text>
          <HomeIcon color={colors.primaryAction} name="arrow" size={19} />
        </View>
      </View>
    </TouchableOpacity>
  );
}
