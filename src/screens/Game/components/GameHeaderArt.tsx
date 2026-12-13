import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { useTheme } from '@/theme';

export type HeaderIllustration = 'matching' | 'rules';

export function GameHeaderArt({ name }: { readonly name: HeaderIllustration }) {
  const { colors } = useTheme();
  const matching = name === 'matching';
  return (
    <Svg
      accessible={false}
      height="100%"
      viewBox={matching ? '0 0 164 93' : '0 0 130 93'}
      width="100%"
    >
      <Defs>
        <LinearGradient id="pkHeaderBlue" x1=".1" x2=".85" y1="0" y2="1">
          <Stop offset="0" stopColor={colors.studySky} />
          <Stop offset="0.3" stopColor={colors.primary} />
          <Stop offset="0.7" stopColor={colors.blueAccent} />
          <Stop offset="1" stopColor={colors.primaryAction} />
        </LinearGradient>
        <LinearGradient id="pkHeaderFace" x1="0" x2="1" y1="0" y2=".85">
          <Stop offset="0" stopColor={colors.white} />
          <Stop offset="0.3" stopColor={colors.studySky} />
          <Stop offset="0.65" stopColor={colors.primary} />
          <Stop offset="1" stopColor={colors.blueAccent} />
        </LinearGradient>
        <LinearGradient id="pkHeaderPaper" x1=".2" x2=".68" y1="0" y2="1">
          <Stop offset="0" stopColor={colors.white} />
          <Stop offset="1" stopColor={colors.studyIce} />
        </LinearGradient>
        <LinearGradient id="pkHeaderGold" x1="0" x2="0" y1="0" y2="1">
          <Stop offset="0" stopColor={colors.amber} />
          <Stop offset="0.26" stopColor={colors.rankGoldLight} />
          <Stop offset="0.5" stopColor={colors.amber} />
          <Stop offset="1" stopColor={colors.orange} />
        </LinearGradient>
        <RadialGradient cx="50%" cy="50%" id="pkHeaderShadow" rx="50%" ry="50%">
          <Stop offset="0" stopColor={colors.blueAccent} stopOpacity={0.35} />
          <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {matching ? <SearchArt /> : <ChecklistArt />}
    </Svg>
  );
}

function ChecklistArt() {
  const { colors } = useTheme();
  return (
    <>
      <Ellipse cx="76" cy="80" fill="url(#pkHeaderShadow)" rx="54" ry="12" />
      <Path
        d="M6 44h11M14 24l8 7"
        fill="none"
        stroke="url(#pkHeaderGold)"
        strokeLinecap="round"
        strokeWidth={4}
      />
      <G transform="matrix(1 .11 -.22 1 44 8)">
        <Rect
          fill={colors.heroBlue}
          height="71"
          rx="7"
          transform="translate(1 4)"
          width="68"
        />
        <Rect fill="url(#pkHeaderBlue)" height="72" rx="7" width="68" />
        <Rect fill="url(#pkHeaderFace)" height="69" rx="7" width="65" />
        <Rect
          fill={colors.primaryAction}
          height="56"
          opacity={0.5}
          rx="4"
          transform="translate(7 9)"
          width="53"
        />
        <Rect
          fill="url(#pkHeaderPaper)"
          height="56"
          rx="4"
          stroke={colors.white}
          transform="translate(6 7)"
          width="53"
        />
        <Path
          d="M16 9V2Q16 -1 21 -1H25Q25 -9 33 -9T41 -1H46Q50 -1 50 2V9Q50 12 46 12H20Q16 12 16 9"
          fill="url(#pkHeaderBlue)"
        />
        <Rect
          fill="url(#pkHeaderFace)"
          height="9"
          rx="3"
          transform="translate(17 0)"
          width="32"
        />
        <Circle cx="33" cy="-3.5" fill={colors.white} r="2" />
        {['20', '40'].map((y) => (
          <G key={y} transform={`translate(13 ${y})`}>
            <Rect
              fill="url(#pkHeaderFace)"
              height="11"
              rx="2.6"
              stroke={colors.blueAccent}
              width="11"
            />
            <Path
              d="M3 4L5.5 7L12 -2"
              fill="none"
              stroke={colors.duelSky}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
            />
            <Rect
              fill="url(#pkHeaderFace)"
              height="4"
              rx="2"
              transform="translate(17 3)"
              width="21"
            />
          </G>
        ))}
      </G>
      <G transform="translate(82 61) rotate(-43)">
        <Rect
          fill="url(#pkHeaderGold)"
          height="13"
          rx="4"
          transform="translate(10 -6)"
          width="43"
        />
        <Path d="M0 0L11 -6V7Z" fill={colors.studyPeach} />
        <Path d="M0 0L11 2V7Z" fill={colors.rankGoldLight} />
        <Path d="M0 0L5 -3V3Z" fill={colors.inkNavy} />
        <Path d="M39 -6V7" stroke={colors.white} strokeWidth={4} />
        <Path d="M42 -6V7" stroke={colors.studyIce} strokeWidth={2} />
        <Path
          d="M12 -3H36"
          stroke={colors.amberLight}
          strokeLinecap="round"
          strokeWidth={1.5}
        />
      </G>
    </>
  );
}

function SearchArt() {
  const { colors } = useTheme();
  return (
    <>
      <Ellipse cx="84" cy="77" fill="url(#pkHeaderShadow)" rx="81" ry="14" />
      <Path
        d="M15 21l12 4M29 6l6 8"
        fill="none"
        stroke="url(#pkHeaderGold)"
        strokeLinecap="round"
        strokeWidth={4}
      />
      {['matrix(.97 .1 -.18 .97 109 18)', 'matrix(1 .04 -.19 1 12 37)'].map(
        (transform) => (
          <G key={transform} transform={transform}>
            <Rect
              fill={colors.studySky}
              height="47"
              rx="6"
              transform="translate(3 4)"
              width="54"
            />
            <Rect
              fill="url(#pkHeaderPaper)"
              height="47"
              rx="6"
              stroke={colors.blueTint}
              strokeWidth={1.3}
              width="55"
            />
            <Circle cx="27" cy="16" fill="url(#pkHeaderFace)" r="7.6" />
            <Path d="M13 36Q13 24 27 24T41 36Z" fill="url(#pkHeaderFace)" />
          </G>
        ),
      )}
      <G transform="translate(99 53) rotate(53)">
        <Rect
          fill={colors.heroBlue}
          height="8"
          rx="3"
          transform="translate(-6 -4)"
          width="18"
        />
        <Rect
          fill="url(#pkHeaderBlue)"
          height="14"
          rx="5"
          transform="translate(9 -7)"
          width="34"
        />
        <Rect
          fill="url(#pkHeaderFace)"
          height="9"
          rx="4"
          transform="translate(10 -6)"
          width="32"
        />
        <Path
          d="M15 -4H36"
          stroke={colors.studySky}
          strokeLinecap="round"
          strokeWidth={2}
        />
      </G>
      <Circle
        cx="83"
        cy="35"
        fill="url(#pkHeaderPaper)"
        r="27"
        stroke="url(#pkHeaderBlue)"
        strokeWidth={8}
      />
      <Circle
        cx="81"
        cy="33"
        fill="none"
        r="28"
        stroke="url(#pkHeaderFace)"
        strokeWidth={5}
      />
      <Path
        d="M64 31Q67 17 81 14"
        fill="none"
        stroke={colors.white}
        strokeLinecap="round"
        strokeWidth={4}
      />
      <Path
        d="M58 21Q74 -3 97 10"
        fill="none"
        stroke={colors.white}
        strokeLinecap="round"
        strokeOpacity={0.7}
        strokeWidth={2}
      />
    </>
  );
}
