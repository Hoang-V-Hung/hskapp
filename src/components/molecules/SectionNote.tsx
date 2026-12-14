import type { ReactNode } from 'react';

import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

export function SectionNote({
  children,
  tinted = false,
}: {
  readonly children: ReactNode;
  readonly tinted?: boolean;
}) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.row,
        { gap: 8, paddingHorizontal: 3 },
        tinted && [
          backgrounds.primaryLight,
          { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 10 },
        ],
      ]}
    >
      <Svg
        accessible={false}
        height={16}
        style={{ marginTop: 1 }}
        viewBox="0 0 24 24"
        width={16}
      >
        <Path
          d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 9h2v6h-2Zm0-4h2v2h-2Z"
          fill={colors.infoBlue}
          fillRule="evenodd"
        />
      </Svg>
      <Text
        style={[
          layout.flex_1,
          fonts.inkMuted,
          { fontSize: 12, lineHeight: 17 },
        ]}
      >
        {children}
      </Text>
    </View>
  );
}
