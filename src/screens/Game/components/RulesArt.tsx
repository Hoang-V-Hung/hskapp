import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

import { useTheme } from '@/theme';

export function GraduationCap() {
  const { colors } = useTheme();
  return (
    <Svg accessible={false} height={48} viewBox="0 0 66 48" width={66}>
      <Defs>
        <LinearGradient id="brim" x1="0" x2="1" y1=".3" y2=".6">
          <Stop offset="0" stopColor={colors.blueAccent} />
          <Stop offset="0.36" stopColor={colors.accentCyan} />
          <Stop offset="0.86" stopColor={colors.blueAccent} />
          <Stop offset="1" stopColor={colors.primaryAction} />
        </LinearGradient>
        <LinearGradient id="mortarboard" x1=".2" x2=".6" y1="0" y2="1">
          <Stop offset="0" stopColor={colors.accentCyan} />
          <Stop offset="1" stopColor={colors.blueAccent} />
        </LinearGradient>
      </Defs>
      <Ellipse
        cx="32"
        cy="41"
        fill={colors.primary}
        opacity={0.19}
        rx="27"
        ry="5"
      />
      <Path d="M13 19V35C13 43 51 43 51 35V19Z" fill="url(#brim)" />
      <Path d="M2 14L32 5L64 14V18L32 31L2 18Z" fill={colors.heroBlue} />
      <Path d="M2 14L32 1L64 14L32 27Z" fill="url(#mortarboard)" />
      <Path
        d="M33 14L54 20V34"
        fill="none"
        stroke={colors.amber}
        strokeWidth={2.4}
      />
      <Path
        d="M54 28Q50 30 50 41Q54 44 58 41Q58 30 54 28"
        fill={colors.rankGold}
      />
      <Path d="M54 31V41" stroke={colors.rankGoldLight} strokeWidth={1.5} />
      <Ellipse cx="33" cy="14" fill={colors.accentCyan} rx="4.5" ry="2.5" />
    </Svg>
  );
}

export function RulesBackdrop() {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg
        accessible={false}
        height="100%"
        preserveAspectRatio="none"
        viewBox="0 0 360 84"
        width="100%"
      >
        <Defs>
          <LinearGradient id="rulesSky" x1="0" x2="1" y1="0" y2=".4">
            <Stop offset="0" stopColor={colors.blueTint} />
            <Stop offset="0.6" stopColor={colors.duelSky} />
            <Stop offset="1" stopColor={colors.accentCyan} stopOpacity={0.24} />
          </LinearGradient>
        </Defs>
        <Path d="M0 0H360V84H0Z" fill="url(#rulesSky)" />
        <Path
          d="M120 84C240 68 265 2 360 0V16Q260 86 218 84ZM257 84Q320 68 360 35V55Q326 84 298 84Z"
          fill={colors.white}
          opacity={0.21}
        />
      </Svg>
    </View>
  );
}

export function RulesTrophy() {
  const { colors } = useTheme();
  return (
    <Svg accessible={false} height="100%" viewBox="0 0 132 100" width="100%">
      <Defs>
        <LinearGradient id="cupGold" x1="0" x2="1" y1="0" y2=".12">
          <Stop offset="0" stopColor={colors.amber} />
          <Stop offset="0.1" stopColor={colors.rankGoldLight} />
          <Stop offset="0.24" stopColor={colors.orangeLight} />
          <Stop offset="0.33" stopColor={colors.rankGoldLight} />
          <Stop offset="0.62" stopColor={colors.amber} />
          <Stop offset="0.88" stopColor={colors.orange} />
          <Stop offset="1" stopColor={colors.rankGoldLight} />
        </LinearGradient>
        <LinearGradient id="bookCover" x1="0" x2=".8" y1="0" y2="1">
          <Stop offset="0" stopColor={colors.studyIce} />
          <Stop offset="0.46" stopColor={colors.accentCyan} />
          <Stop offset="1" stopColor={colors.primary} />
        </LinearGradient>
        <LinearGradient id="bookEdge">
          <Stop offset="0" stopColor={colors.primary} />
          <Stop offset="0.22" stopColor={colors.accentCyan} />
          <Stop offset="0.55" stopColor={colors.blueAccent} />
          <Stop offset="1" stopColor={colors.heroBlue} />
        </LinearGradient>
      </Defs>
      <Ellipse
        cx="67"
        cy="91"
        fill={colors.primary}
        opacity={0.13}
        rx="63"
        ry="8"
      />
      <Ellipse
        cx="67"
        cy="91"
        fill={colors.primaryAction}
        opacity={0.13}
        rx="53"
        ry="6"
      />
      {['translate(0 0)', 'translate(6 -13)'].map((transform) => (
        <G key={transform} transform={transform}>
          <Path
            d="M9 75L51 68L114 79L114 91L70 99L9 88Q6 87 9 85Z"
            fill="url(#bookEdge)"
          />
          <Path
            d="M10 76L70 86L112 80V89L70 96L10 85Q13 81 10 76"
            fill={colors.white}
          />
          <Path d="M70 86L112 79V89L70 96Z" fill={colors.studyIce} />
          <Path
            d="M24 83L67 90M27 86L67 93M76 91L103 87"
            stroke={colors.panelBorder}
            strokeWidth={0.8}
          />
          <Path
            d="M9 74Q4 74 7 77L69 88L114 80V78L69 85Z"
            fill={colors.blueAccent}
          />
          <Path d="M8 74L48 67L114 78L69 86Z" fill="url(#bookCover)" />
          <Path
            d="M25 78Q29 84 25 90L36 92Q39 86 36 80Z"
            fill="url(#bookEdge)"
          />
        </G>
      ))}
      <Ellipse
        cx="72"
        cy="70"
        fill={colors.primaryAction}
        opacity={0.27}
        rx="29"
        ry="4.4"
      />
      <Path
        d="M62 46H80L76 53V59Q76 62 88 63L90 68Q71 74 52 68L54 63Q66 62 66 59V53Z"
        fill="url(#cupGold)"
        stroke={colors.rankGold}
      />
      <Ellipse cx="71" cy="64" fill={colors.rankGoldLight} rx="17" ry="2.4" />
      <Path
        d="M51 16C22 7 39 40 57 41M91 16C120 7 103 40 85 41"
        fill="none"
        stroke={colors.rankGold}
        strokeWidth={5.5}
      />
      <Path
        d="M51 14C23 6 39 38 57 39M91 14C119 6 103 38 85 39"
        fill="none"
        stroke={colors.rankGoldLight}
        strokeWidth={2}
      />
      <Path
        d="M47 7Q72 0 95 7C95 32 90 51 71 51C52 51 47 32 47 7Z"
        fill="url(#cupGold)"
        stroke={colors.rankGold}
      />
      <Ellipse
        cx="71"
        cy="7"
        fill={colors.amber}
        rx="24"
        ry="4.3"
        stroke={colors.rankGoldLight}
        strokeWidth={2}
      />
      <Path
        d="M51 8Q70 12 91 8"
        fill="none"
        stroke={colors.white}
        strokeWidth={1.4}
      />
      <Path
        d="M71 17L74.8 24.2L83 25.4L77 31L78.5 39L71 35.5L63.5 39L65 31L59 25.4L67.2 24.2Z"
        fill={colors.amberLight}
        stroke={colors.white}
        strokeLinejoin="round"
        strokeWidth={1.6}
      />
    </Svg>
  );
}
