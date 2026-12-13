import type { ViewStyle } from 'react-native';

import { Image, View } from 'react-native';

import audioArt from '@/theme/assets/images/learning-audio.png';
import headerArt from '@/theme/assets/images/learning-headers.png';
import levelArt from '@/theme/assets/images/learning-levels.png';
import practiceArt from '@/theme/assets/images/learning-practice.png';

// Each illustration is framed in source pixels, including its soft shadow.
const practice = { sheetHeight: 1536, sheetWidth: 1024, source: practiceArt };
const audio = { sheetHeight: 1254, sheetWidth: 1254, source: audioArt };
const exams = { sheetHeight: 1536, sheetWidth: 1024, source: headerArt };
const headers = {
  clipboard: { ...exams, height: 485, width: 710, x: 142, y: 529 },
  exam: { ...exams, height: 506, width: 666, x: 162, y: 1030 },
  listening: { ...audio, height: 567, width: 915, x: 165, y: 673 },
  reading: { ...practice, height: 470, width: 908, x: 54, y: 571 },
  skills: { ...audio, height: 575, width: 938, x: 148, y: 37 },
  speaking: { ...practice, height: 555, width: 874, x: 62, y: 14 },
  writing: { ...practice, height: 494, width: 912, x: 54, y: 1042 },
};

const tileSize = 512;
const columns = 3;
const fullPercent = 100;
const percent = (ratio: number): `${number}%` => `${ratio * fullPercent}%`;

export function LearningArt({
  art,
  style,
}: {
  readonly art: keyof typeof headers | number;
  readonly style: ViewStyle;
}) {
  const { height, sheetHeight, sheetWidth, source, width, x, y } =
    typeof art === 'number'
      ? {
          height: tileSize,
          sheetHeight: 2 * tileSize,
          sheetWidth: columns * tileSize,
          source: levelArt,
          width: tileSize,
          x: ((art - 1) % columns) * tileSize,
          y: Math.floor((art - 1) / columns) * tileSize,
        }
      : headers[art];
  return (
    <View
      pointerEvents="none"
      style={[{ aspectRatio: width / height, overflow: 'hidden' }, style]}
    >
      <Image
        accessible={false}
        resizeMode="stretch"
        source={source}
        style={{
          height: percent(sheetHeight / height),
          left: percent(-x / width),
          position: 'absolute',
          top: percent(-y / height),
          width: percent(sheetWidth / width),
        }}
      />
    </View>
  );
}
