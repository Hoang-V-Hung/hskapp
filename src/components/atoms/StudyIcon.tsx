import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

const boldStroke = 2.8;
const outlines = {
  account:
    'M18 8a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM2 22v-2.5C2 16 6 15 12 15s10 1 10 4.5V22Z',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  back: 'M21 12H3m8-8-8 8 8 8',
  book: 'M12 5v16M2 4c4-1.5 7-1.2 10 1 3-2.2 6-2.5 10-1v15c-4-1.5-7-1.2-10 2-3-3.2-6-3.5-10-2Z',
  bowl: 'M2 11h20a10 10 0 0 1-20 0ZM8 21h8M6 7c-2-2 2-3 0-5m6 5c-2-2 2-3 0-5m6 5c-2-2 2-3 0-5',
  calendar:
    'M4 4.5h16a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1ZM3 8h18M8 2v4m8-4v4M8 14l3 3 5-5',

  camera:
    'M3 6h4l2-3h6l2 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  check: 'm5 12 4.5 4.5L19 7',
  chevron: 'm9 5 7 7-7 7',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  close: 'M5 5l14 14M19 5 5 19',
  document: 'M5 2h9l6 6v13H4V2h1M14 2v6h6M8 12h8M8 16h5',
  done: 'M21.5 12a9.5 9.5 0 1 1-3.6-7.5M8 11.5l3.5 3.5L21 5.5',
  down: 'm5 9 7 7 7-7',
  duel: 'M3 2l4 1 11 12-3 3L3 6 3 2ZM13.5 19.5l6-6M17 17l5 5M14 7l3-4 4-1-1 4-3.5 4M7 13l-2 2 4 4 2-2M4 14l6 6M7 17l-5 5',
  exercise:
    'M8 12h8M1 12h1m20 0h1M2 9q0-1 1-1h2v8H3q-1 0-1-1ZM19 8h2q1 0 1 1v6q0 1-1 1h-2ZM5 6q0-1 1-1h1q1 0 1 1v12q0 1-1 1H6q-1 0-1-1ZM16 6q0-1 1-1h1q1 0 1 1v12q0 1-1 1h-1q-1 0-1-1Z',
  eyeOff:
    'm3 3 18 18M9 5.8Q10.5 5 12 5q6 0 10 7-1.2 2.1-3 3.7M6 7Q3.5 9 2 12q4 7 10 7 2.4 0 4.5-1.2M10 10a3 3 0 0 0 4.2 4.2',
  game: 'M7.5 5.5c-3 0-4.3 2-5 5l-1 5c-.7 3.8 2.4 5.5 5 3l2.5-2.6h6l2.5 2.6c2.6 2.5 5.7.8 5-3l-1-5c-.7-3-2-5-5-5l-4.5.9zM6 11h4M8 9v4M16 11h.2M18.5 9h.2',
  graduation: 'M1 8 12 2.5 23 8l-11 5.5L1 8Zm4 2v6c0 4 14 4 14 0v-6m4-2v8',
  grid: 'M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM15 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1ZM15 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Z',
  headphones:
    'M3 14v-3a9 9 0 1 1 18 0v3M3 13H2v6a2 2 0 0 0 2 2h3v-8H3m18 0h1v6a2 2 0 0 1-2 2h-3v-8h4',
  home: 'M2 11.5 12 2l10 9.5M4 10v11h5.5v-7h5v7H20V10',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7.2v.3',
  key: 'M11 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0Zm0 0h12m-3 0v4m-4-4v3',
  levelChange:
    'M1.8 8A11 11 0 0 1 22 6.5L19 7.2m3-.7-.4-3.4M22.2 16A11 11 0 0 1 2 17.5l3-.7m-3 .7.4 3.4',
  logout: 'M13 3H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9M10 12h12m-5-5 5 5-5 5',
  mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0V5m-3 6v1a6 6 0 0 0 12 0v-1m-6 7v4m-4 0h8',
  mockExam:
    'M10 21H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v5M7 10l2.5 2.5L14 8m-2 14 1-4 6-6 3 3-6 6-4 1Z',
  pen: 'm14 5 5 5M3 21l6-1L21 8q1.5-1.5 0-3l-2-2q-1.5-1.5-3 0L4 15Z',
  profile:
    'M10 2h4l.6 2.4 2.4 1.4 2.4-.8 2 3.5-1.8 1.9v3.2l1.8 1.9-2 3.5-2.4-.8-2.4 1.4L14 22h-4l-.6-2.4L7 18.2l-2.4.8-2-3.5 1.8-1.9v-3.2L2.6 8.5l2-3.5 2.4.8 2.4-1.4ZM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 0 1 6.8 0',
  redo: 'M21 11a9 9 0 1 0-1.4 6M21 4v7h-7',
  repeat: 'M3 10a9 9 0 0 1 17-2l1 2m0-5v5h-5m5 4a9 9 0 0 1-17 2l-1-2m0 5v-5h5',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  shield: 'M12 1.5 22 6v6q0 6-10 10.5Q2 18 2 12V6ZM8 12l3 3 5-6',
  stats: 'M4 21v-7m5.5 7V8m5 13V11M20 21V3',
  stopwatch:
    'M21 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 9v5l3 2M10 1h4m-2 0v4m7 2 2-2',
  swap: 'M3 12h18M7 8l-4 4 4 4m10-8 4 4-4 4',
  target:
    'M21.5 10a9.5 9.5 0 1 1-7.5-7.5M17 11a5 5 0 1 1-4-4M12 12l7-7m-2 2V4l3-3v3h3l-3 3Z',
  week: 'M5 4.5h14a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2ZM3 9h18M8 2v4m8-4v4',
};
const solid = {
  activity: 'M2 12h3v9H2ZM7.5 8h3v13h-3ZM13 2h3v19h-3Zm5.5 8h3v11h-3Z',
  bars: 'M3 13q0-1 1-1h2q1 0 1 1v8H3ZM10 8q0-1 1-1h2q1 0 1 1v13h-4ZM17 3q0-1 1-1h2q1 0 1 1v18h-4Z',
  bolt: 'M10 1h11l-7 9h6L6 23l4-10H4Z',
  handshake:
    'M0 10 4 4l3 2-4 7ZM17 6l3-2 4 6-3 3ZM8 6l3 .5-2.5 2a2 2 0 0 0 2.6 3l2-1.5 5 5a1 1 0 0 1-1.5 1.4l-2-2-.6.6 2 2a1 1 0 0 1-1.5 1.3L12.2 16l-.7.6 1.6 1.7a1 1 0 0 1-1.4 1.4L4 13Zm8.5 1L20 13l-1.3 1.2-5.4-5.4-2.8 1.9c-1 .7-2-.5-1.3-1.2L13.4 6zM4 15l.6-.6L6 16l-.6.6C4 18 2.8 16.2 4 15Zm2 2 .6-.6L8 18l-.6.6C6 20 4.8 18.2 6 17Zm2 2 .6-.6L10 20l-.6.6C8 22 6.8 20.2 8 19Z',
  list: 'M2 3h4v4H2zM10 3h12v4H10zM2 10h4v4H2zM10 10h12v4H10zM2 17h4v4H2zM10 17h12v4H10z',
  paw: 'M12 11c-3.5 0-8 5-8 8 0 2 1.8 3.3 4.3 2.6a12 12 0 0 1 7.4 0C18.2 22.3 20 21 20 19c0-3-4.5-8-8-8ZM4 7a2.5 3.2-25 1 0 .1 6.4A2.5 3.2-25 1 0 4 7ZM8.6 2a2.6 3.5 0 1 0 .1 7 2.6 3.5 0 1 0-.1-7ZM15.4 2a2.6 3.5 0 1 0 .1 7 2.6 3.5 0 1 0-.1-7ZM20 7a2.5 3.2 25 1 0 .1 6.4A2.5 3.2 25 1 0 20 7Z',
  play: 'M5 3.8a2 2 0 0 1 3-1.7l13 8.2a2 2 0 0 1 0 3.4L8 21.9a2 2 0 0 1-3-1.7Z',
  server:
    'M3 2h18a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM4 5v3h3V5ZM10 5v3h2V5Zm6 1v1h4V6ZM3 13h18a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2ZM4 16v3h3v-3Zm6 0v3h2v-3Zm6 1v1h4v-1Z',
  trash: 'M8 3h2V1h4v2h2l1 1h5v2H2V4h5Zm-4 5h16l-1 12q0 2-2 2H7q-2 0-2-2Z',
  trophy:
    'M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0011 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 003.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z',
};

export type StudyIconName = keyof typeof outlines | keyof typeof solid;

export function StudyIcon({
  color = undefined,
  name,
  size,
}: {
  readonly color?: string;
  readonly name: StudyIconName;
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
              : name === 'levelChange'
                ? 1
                : 2
          }
        />
      )}
    </Svg>
  );
}
