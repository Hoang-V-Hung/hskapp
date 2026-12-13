import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

const sizes = { compact: 48, regular: 62 };

export function AuthDivider({ compact }: { readonly compact: boolean }) {
  const { backgrounds, fonts, layout } = useTheme();
  const line = [layout.flex_1, backgrounds.outline, { height: 1 }];

  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        { gap: 16, minHeight: compact ? sizes.compact : sizes.regular },
      ]}
    >
      <View style={line} />
      <Text style={[fonts.inkMuted, fonts.size_16]}>Hoặc</Text>
      <View style={line} />
    </View>
  );
}

export default AuthDivider;
