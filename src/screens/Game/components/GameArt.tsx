import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';
import gameArt from '@/theme/assets/images/game-pk.png';

const sheet = { height: 1536, width: 1024 };
const frames = {
  controller: { height: 512, width: 820, x: 94, y: 4 },
  medal: { height: 491, width: 500, x: 232, y: 515 },
  trophy: { height: 528, width: 972, x: 26, y: 1008 },
};
const full = 100;
const waveOpacity = 0.35;
const percent = (ratio: number): `${number}%` => `${ratio * full}%`;

export function GameArt({ name }: { readonly name: keyof typeof frames }) {
  const { height, width, x, y } = frames[name];
  return (
    <View
      pointerEvents="none"
      style={{ aspectRatio: width / height, overflow: 'hidden', width: '100%' }}
    >
      <Image
        accessible={false}
        resizeMode="stretch"
        source={gameArt}
        style={{
          height: percent(sheet.height / height),
          left: percent(-x / width),
          position: 'absolute',
          top: percent(-y / height),
          width: percent(sheet.width / width),
        }}
      />
    </View>
  );
}

export function Laurel({
  right = false,
  small = false,
}: {
  readonly right?: boolean;
  readonly small?: boolean;
}) {
  const { colors } = useTheme();
  const size = small ? { height: 22, width: 14 } : { height: 36, width: 27 };
  return (
    <Svg
      accessible={false}
      height={size.height}
      viewBox="0 0 30 40"
      width={size.width}
    >
      <G transform={right ? 'translate(30 0) scale(-1 1)' : undefined}>
        <Path
          d="M7 7Q6 30 29 38"
          fill="none"
          stroke={colors.rankGold}
          strokeLinecap="round"
          strokeWidth={1.3}
        />
        <Path
          d="M7 10Q5 4 12 0Q13 6 7 10M8 19Q0 16 1 7Q8 11 8 19M12 27Q3 26 1 18Q9 19 12 27M19 34Q10 35 5 29Q13 27 19 34M26 37Q19 42 12 37Q18 34 26 37Z"
          fill={colors.rankGold}
        />
        <Path
          d="M9 20Q8 12 15 9Q16 16 9 20M14 28Q11 20 18 16Q19 23 14 28M21 34Q16 28 21 24Q25 29 21 34Z"
          fill={colors.amber}
        />
      </G>
    </Svg>
  );
}

export function PanelTint() {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg
        accessible={false}
        height="100%"
        preserveAspectRatio="none"
        viewBox="0 0 100 100"
        width="100%"
      >
        <Defs>
          <LinearGradient id="pkTint" x1="0" x2="0.12" y1="0" y2="1">
            <Stop offset="0" stopColor={colors.white} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.duelSky} stopOpacity={0.36} />
          </LinearGradient>
        </Defs>
        <Path d="M0 0H100V100H0Z" fill="url(#pkTint)" />
      </Svg>
    </View>
  );
}

export function Versus() {
  const { colors } = useTheme();
  return (
    <Svg accessible={false} height={50} viewBox="0 0 138 50" width={138}>
      <Defs>
        <LinearGradient id="pkVS" x1="0" x2="0.3" y1="0" y2="1">
          <Stop offset="0" stopColor={colors.studySky} />
          <Stop offset="0.48" stopColor={colors.primary} />
          <Stop offset="1" stopColor={colors.blueAccent} />
        </LinearGradient>
      </Defs>
      <Path
        d="M39 6H51L53 31 67 6H80L57 43H44ZM99 17C93 12 83 12 83 16C82 20 102 19 99 31C96 48 72 46 63 38L70 30C76 36 87 37 88 32C89 28 69 29 72 17C75 2 96 2 105 10Z"
        fill="url(#pkVS)"
      />
      <Path
        d="M4 27h15m-4-18 8 6m-6 27 7-5M134 27h-15m4-18-8 6m6 27-7-5"
        stroke={colors.primary}
        strokeLinecap="round"
        strokeWidth={4.5}
      />
    </Svg>
  );
}

export function Waves({ result = false }: { readonly result?: boolean }) {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg
        accessible={false}
        height="100%"
        preserveAspectRatio="none"
        viewBox="0 0 360 164"
        width="100%"
      >
        <Defs>
          <LinearGradient id="pkWaves" x1="0" x2="0" y1="0" y2="1">
            <Stop offset="0" stopColor={colors.studyIce} stopOpacity={0.78} />
            <Stop
              offset="1"
              stopColor={result ? colors.white : colors.duelSky}
              stopOpacity={result ? 1 : waveOpacity}
            />
          </LinearGradient>
        </Defs>
        <Path
          d={
            result
              ? 'M0 15C58 16 58 77 170 68S269 66 302 44Q338 14 360 16V164H0Z'
              : 'M0 72C46 34 123 155 234 98S321 56 360 71V164H0Z'
          }
          fill="url(#pkWaves)"
        />
        <Path
          d={
            result
              ? 'M0 59C127 99 149 42 236 71S318 47 360 50V164H0Z'
              : 'M0 111Q42 117 125 101T237 99Q308 122 360 92V0H0Z'
          }
          fill={colors.white}
          opacity={0.3}
        />
      </Svg>
    </View>
  );
}
