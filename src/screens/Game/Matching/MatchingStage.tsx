import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import { useTheme } from '@/theme';

export function MatchingStage() {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg
        accessible={false}
        height="100%"
        preserveAspectRatio="none"
        viewBox="0 0 390 286"
        width="100%"
      >
        <Defs>
          <LinearGradient id="matchSky" x1="0" x2="0" y1="0" y2="1">
            <Stop offset="0" stopColor={colors.blueTint} />
            <Stop offset="1" stopColor={colors.white} />
          </LinearGradient>
          <LinearGradient id="matchBeam" x1="0" x2="0" y1="0" y2="1">
            <Stop offset="0" stopColor={colors.white} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.accentCyan} stopOpacity={0.22} />
          </LinearGradient>
          <LinearGradient id="matchRim">
            <Stop offset="0" stopColor={colors.primary} />
            <Stop offset="0.22" stopColor={colors.studyIce} />
            <Stop offset="0.58" stopColor={colors.accentCyan} />
            <Stop offset="0.87" stopColor={colors.studyIce} />
            <Stop offset="1" stopColor={colors.primary} />
          </LinearGradient>
          <RadialGradient cx="50%" cy="50%" id="matchGlow" rx="50%" ry="50%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={0.44} />
            <Stop offset="1" stopColor={colors.accentCyan} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Path
          d="M0 26Q42 -5 117 26T233 37Q336 -28 390 29V260H0Z"
          fill="url(#matchSky)"
        />
        <Ellipse cx="195" cy="260" fill="url(#matchSky)" rx="191" ry="32" />
        <Ellipse
          cx="195"
          cy="259"
          fill={colors.white}
          opacity={0.72}
          rx="146"
          ry="25"
          stroke={colors.blueBorder}
          strokeWidth={3}
        />
        <Ellipse
          cx="195"
          cy="255"
          fill={colors.blueTint}
          rx="111"
          ry="19"
          stroke={colors.studyIce}
          strokeWidth={3}
        />
        <Ellipse cx="195" cy="253" fill={colors.white} rx="111" ry="18" />
        <Ellipse cx="195" cy="258" fill="url(#matchGlow)" rx="99" ry="18" />
        <Path
          d="M120 245V254C120 269 270 269 270 254V245Z"
          fill="url(#matchRim)"
        />
        <Ellipse cx="195" cy="249" fill={colors.studyIce} rx="75" ry="11" />
        <Ellipse
          cx="195"
          cy="245"
          fill={colors.white}
          rx="75"
          ry="11"
          stroke={colors.blueBorder}
        />
        <Ellipse cx="195" cy="243" fill={colors.studyIce} rx="51" ry="7" />
        <Ellipse cx="195" cy="243" fill="url(#matchGlow)" rx="40" ry="5" />
        <Path
          d="M0 34C70 88 86 4 177 43S325 0 390 48V113C327 5 230 77 164 55S39 24 0 52Z"
          fill={colors.white}
          opacity={0.36}
        />
        <Path d="M98 85H292L209 244Q195 249 181 244Z" fill="url(#matchBeam)" />
      </Svg>
    </View>
  );
}
