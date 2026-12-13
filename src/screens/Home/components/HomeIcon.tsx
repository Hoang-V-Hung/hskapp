import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

const boldStroke = 2.8;
const outlines = {
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  book: 'M12 5v16M2 4c4-1.5 7-1.2 10 1 3-2.2 6-2.5 10-1v15c-4-1.5-7-1.2-10 2-3-3.2-6-3.5-10-2Z',
  calendar:
    'M4 4.5h16a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1ZM3 8h18M8 2v4m8-4v4M8 14l3 3 5-5',
  check: 'm5 12 4.5 4.5L19 7',
  chevron: 'm9 5 7 7-7 7',
  done: 'M21.5 12a9.5 9.5 0 1 1-3.6-7.5M8 11.5l3.5 3.5L21 5.5',
  headphones:
    'M3 14v-3a9 9 0 1 1 18 0v3M3 13H2v6a2 2 0 0 0 2 2h3v-8H3m18 0h1v6a2 2 0 0 1-2 2h-3v-8h4',
  mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0V5m-3 6v1a6 6 0 0 0 12 0v-1m-6 7v4m-4 0h8',
  pen: 'm14 5 5 5M3 21l6-1L21 8q1.5-1.5 0-3l-2-2q-1.5-1.5-3 0L4 15Z',
  repeat: 'M3 10a9 9 0 0 1 17-2l1 2m0-5v5h-5m5 4a9 9 0 0 1-17 2l-1-2m0 5v-5h5',
  target:
    'M21.5 10a9.5 9.5 0 1 1-7.5-7.5M17 11a5 5 0 1 1-4-4M12 12l7-7m-2 2V4l3-3v3h3l-3 3Z',
};
const solid = {
  bars: 'M3 13q0-1 1-1h2q1 0 1 1v8H3ZM10 8q0-1 1-1h2q1 0 1 1v13h-4ZM17 3q0-1 1-1h2q1 0 1 1v18h-4Z',
  play: 'M5 3.8a2 2 0 0 1 3-1.7l13 8.2a2 2 0 0 1 0 3.4L8 21.9a2 2 0 0 1-3-1.7Z',
  trophy:
    'M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0011 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 003.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z',
};

export type HomeIconName = keyof typeof outlines | keyof typeof solid;

export function HomeIcon({
  color = undefined,
  name,
  size,
}: {
  readonly color?: string;
  readonly name: HomeIconName;
  readonly size: number;
}) {
  const { colors } = useTheme();
  const ink = color ?? colors.blueAccent;
  return (
    <Svg
      accessible={false}
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      {name in solid ? (
        <Path d={solid[name as keyof typeof solid]} fill={ink} />
      ) : (
        <Path
          d={outlines[name as keyof typeof outlines]}
          stroke={ink}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={
            name === 'check' || name === 'arrow' || name === 'chevron'
              ? boldStroke
              : 2
          }
        />
      )}
    </Svg>
  );
}
