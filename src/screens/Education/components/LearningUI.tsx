import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

type GradientProps = {
  readonly banner?: boolean;
  readonly end?: string;
  readonly start?: string;
  readonly waves?: boolean;
};

const compactWidth = 360;
const tallRatio = 1.88;

export function LearningBackHeader({
  onBack,
  title,
}: {
  readonly onBack: () => void;
  readonly title: string;
}) {
  const { colors, fonts, layout } = useTheme();
  const { compact } = useStudyLayout();
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        {
          alignSelf: 'center',
          gap: 6,
          maxWidth: 560,
          paddingHorizontal: 10,
          paddingVertical: 10,
          width: '100%',
        },
      ]}
    >
      <TouchableOpacity
        accessibilityLabel="Quay lại"
        accessibilityRole="button"
        onPress={onBack}
        style={[
          layout.itemsCenter,
          layout.justifyCenter,
          { height: 44, width: 40 },
        ]}
      >
        <StudyIcon color={colors.studyBlue} name="back" size={24} />
      </TouchableOpacity>
      <Text
        accessibilityRole="header"
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        numberOfLines={1}
        style={[
          layout.flex_1,
          fonts.inkNavy,
          fonts.weight_900,
          { fontSize: 24, includeFontPadding: false, letterSpacing: -0.55 },
          compact && { fontSize: 20 },
        ]}
      >
        {title}
      </Text>
    </View>
  );
}

export function SectionTitle({
  compact = false,
  title,
}: {
  readonly compact?: boolean;
  readonly title: string;
}) {
  const { colors, fonts, layout } = useTheme();
  const { tall } = useStudyLayout();
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        { gap: 10, marginVertical: 13 },
        tall && { marginBottom: 17, marginTop: 22 },
      ]}
    >
      <View
        style={{
          backgroundColor: colors.studyGlow,
          borderRadius: 4,
          height: 19,
          overflow: 'hidden',
          width: 5,
        }}
      >
        <StudyGradient start={colors.studyHighlight} />
      </View>
      <Text
        accessibilityRole="header"
        style={[
          fonts.inkNavy,
          fonts.size_20,
          compact && { fontSize: 18 },
          fonts.weight_900,
          { letterSpacing: -0.4 },
        ]}
      >
        {title}
      </Text>
    </View>
  );
}

export function StudyGradient({
  banner = false,
  end = undefined,
  start = undefined,
  waves = false,
}: GradientProps) {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg
        height="100%"
        preserveAspectRatio="none"
        viewBox="0 0 240 120"
        width="100%"
      >
        <Defs>
          {banner ? (
            <LinearGradient id="study" x1="25%" x2="8%" y1="0%" y2="85%">
              <Stop offset="0" stopColor={colors.studyHighlight} />
              <Stop offset="0.52" stopColor={colors.studyBlue} />
              <Stop offset="1" stopColor={colors.studyDeep} />
            </LinearGradient>
          ) : (
            <LinearGradient id="study" x1="15%" x2="85%" y1="0%" y2="100%">
              <Stop offset="0" stopColor={start ?? colors.studyGlow} />
              <Stop offset="0.32" stopColor={start ?? colors.studyGlow} />
              <Stop offset="1" stopColor={end ?? colors.studyBlue} />
            </LinearGradient>
          )}
        </Defs>
        <Rect fill="url(#study)" height={120} width={240} />
        {banner ? (
          <>
            <Path
              d="M28 120Q100 72 150 94T240 48V120Z"
              fill={colors.studyHighlight}
              fillOpacity={0.37}
            />
            <Path
              d="M74 120C149 43 178 120 240 43V120Z"
              fill={colors.studyDeep}
              fillOpacity={0.72}
            />
            <Path
              d="M104 120C151 82 181 110 240 73V120Z"
              fill={colors.studyHighlight}
              fillOpacity={0.4}
            />
          </>
        ) : undefined}
        {waves ? (
          <>
            <Path
              d="M42 120C98 51 156 96 201 50Q225 29 240 32V120Z"
              fill={colors.white}
              fillOpacity={0.14}
            />
            <Path
              d="M95 120C149 52 184 104 240 67V120Z"
              fill={end ?? colors.studyBlue}
              fillOpacity={0.42}
            />
            <Path
              d="M130 120C164 84 197 127 240 84V120Z"
              fill={colors.white}
              fillOpacity={0.18}
            />
          </>
        ) : undefined}
      </Svg>
    </View>
  );
}

export function useStudyLayout() {
  const { fontScale, height, width } = useWindowDimensions();
  return {
    compact: width < compactWidth,
    fontScale,
    tall: height / width > tallRatio,
    width,
  };
}
