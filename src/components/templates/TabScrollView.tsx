import type { ReactNode, Ref } from 'react';

import { ScrollView } from 'react-native';

import { useTheme } from '@/theme';

const defaultWidth = 540;

type Props = {
  readonly children: ReactNode;
  readonly grow?: boolean;
  readonly maxWidth?: number;
  readonly paddingBottom?: number;
  readonly ref?: Ref<ScrollView>;
};

export function TabScrollView({
  children,
  grow = false,
  maxWidth = defaultWidth,
  paddingBottom = 0,
  ref: scrollReference = undefined,
}: Props) {
  const { layout } = useTheme();
  return (
    <ScrollView
      contentContainerStyle={[
        layout.fullWidth,
        { alignSelf: 'center', maxWidth, paddingBottom },
        grow && { flexGrow: 1 },
      ]}
      ref={scrollReference}
      showsVerticalScrollIndicator={false}
      style={layout.flex_1}
    >
      {children}
    </ScrollView>
  );
}
