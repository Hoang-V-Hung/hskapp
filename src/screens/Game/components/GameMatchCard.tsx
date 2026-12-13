import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

import { Versus, Waves } from './GameArt';

export function GameMatchCard({
  onRules,
  onSearch,
}: {
  readonly onRules: () => void;
  readonly onSearch: () => void;
}) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <View
      style={[
        backgrounds.blueTint,
        layout.itemsCenter,
        { borderRadius: 17, overflow: 'hidden', paddingTop: 12 },
      ]}
    >
      <Waves />
      <Text
        style={[
          fonts.inkNavy,
          fonts.weight_900,
          fonts.alignCenter,
          { fontSize: 23, letterSpacing: -0.5, lineHeight: 30 },
        ]}
      >
        Bạn đã sẵn sàng?
      </Text>
      <View style={{ marginVertical: 5 }}>
        <Versus />
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onSearch}
        style={[
          layout.row,
          layout.itemsCenter,
          layout.justifyCenter,
          backgrounds.primaryAction,
          {
            borderRadius: 24,
            gap: 12,
            minHeight: 42,
            paddingHorizontal: 14,
            paddingVertical: 6,
            width: '83%',
          },
        ]}
      >
        <Text
          style={[
            fonts.white,
            fonts.alignCenter,
            fonts.weight_800,
            { flexShrink: 1, fontSize: 18 },
          ]}
        >
          Bắt đầu tìm người
        </Text>
        <StudyIcon color={colors.white} name="arrow" size={20} />
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        hitSlop={{ bottom: 6, left: 10, right: 10 }}
        onPress={onRules}
        style={[
          layout.row,
          layout.itemsCenter,
          layout.justifyCenter,
          { gap: 7, minHeight: 35 },
        ]}
      >
        <StudyIcon color={colors.inkNavy} name="info" size={17} />
        <Text style={[fonts.inkNavy, fonts.weight_500, { fontSize: 14 }]}>
          Thông tin luật chơi
        </Text>
      </TouchableOpacity>
    </View>
  );
}
