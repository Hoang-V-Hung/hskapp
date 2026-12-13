import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

export function StudyBook() {
  const { colors } = useTheme();
  return (
    <Svg height="100%" viewBox="-3 -1 170 120" width="100%">
      <Defs>
        <LinearGradient id="cover" x1="0%" x2="85%" y1="0%" y2="100%">
          <Stop offset="0" stopColor={colors.white} />
          <Stop offset="0.6" stopColor={colors.accentCyan} />
          <Stop offset="1" stopColor={colors.primary} />
        </LinearGradient>
        <LinearGradient id="page" x1="0%" x2="100%" y1="40%" y2="60%">
          <Stop offset="0" stopColor={colors.blueBorder} />
          <Stop offset="0.12" stopColor={colors.white} />
          <Stop offset="0.75" stopColor={colors.white} />
          <Stop offset="1" stopColor={colors.fieldBorder} />
        </LinearGradient>
      </Defs>
      <G transform="translate(18 4) rotate(8 66 50)">
        <Path
          d="M6 18h131q9 0 7 9l-9 70q-1 7-9 7H69q-12 7-22 0H-5q-7 0-6-6Z"
          fill={colors.inkNavy}
          fillOpacity={0.14}
        />
        <Path
          d="M6 12h127q8 0 7 8l-8 69q-1 6-8 6H68q-12 8-22 0H-6q-7 0-6-7L-1 19q1-7 7-7Z"
          fill="url(#cover)"
          stroke={colors.primary}
          strokeWidth={2}
        />
        <Path
          d="M4 10h126l-6 76q-34-4-67 5-26-8-63-4Z"
          fill={colors.blueBorder}
        />
        <Path
          d="M5 9h125l-8 71q-38-4-65 9-25-10-62-7Z"
          fill={colors.primaryLight}
          stroke={colors.white}
          strokeWidth={2}
        />
        <Path
          d="M8 11Q8 7 12 6Q49 1 67 13L57 88Q36 73 0 78Q-4 78-3 74Z"
          fill="url(#page)"
        />
        <Path
          d="M67 13Q90 1 122 6Q126 6 126 10L119 75Q119 79 115 78Q77 75 57 88Z"
          fill="url(#page)"
        />
        <Path
          d="M9 9Q9 7 12 6Q48 1 67 13Q90 1 122 6Q125 6 126 9"
          fill="none"
          stroke={colors.white}
          strokeWidth={2}
        />
        <Path d="M67 14 57 86" stroke={colors.fieldBorder} strokeWidth={1} />
        <Path
          d="M80 25q12-4 29-3M79 34q12-4 29-3M78 43q12-4 29-3M77 52q12-4 25-3M76 61q11-4 21-3"
          fill="none"
          stroke={colors.primary}
          strokeLinecap="round"
          strokeOpacity={0.26}
          strokeWidth={3.4}
        />
        <Path
          d="M20 23q9 1 6 5-2 1-6-5m-2 8q9 0 6 4-2 1-6-4m1 13q4 1 10-14l-5 18q-3 2-5-4m10-20 14-2 2-2 4 2-2 3q-1 8-5 14 5 5 13 7l-6 3q-6-3-10-8-5 6-14 9 8-5 12-11-5-6-6-13l-2 1Zm4 2q2 6 7 11 3-6 3-13Z"
          fill={colors.primaryAction}
          fillRule="evenodd"
          transform="translate(-5 1) scale(1.13)"
        />
      </G>
    </Svg>
  );
}
