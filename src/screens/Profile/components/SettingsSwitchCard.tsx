import { Switch, Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { SettingsPanel } from './SettingsPanel';

const settings = {
  display: {
    description: 'Chọn cách hiển thị bài học trên thiết bị này.',
    help: 'Tắt để tập nhớ mặt chữ khi luyện tập. Khi cần xem cách đọc, chạm vào “Hiện pinyin” ngay trong bài.',
    icon: 'book',
    label: 'Hiện pinyin trong bài học',
    title: 'Hiển thị khi học',
  },
  privacy: {
    description: 'Kiểm soát thông tin hiển thị trên trang chủ.',
    help: 'Khi bật, bảng xếp hạng trên trang chủ sẽ ẩn tên và ảnh của bạn trên thiết bị này. Người khác vẫn thấy hồ sơ của bạn trên thiết bị của họ.',
    icon: 'shield',
    label: 'Hiển thị hoạt động ẩn danh trên trang chủ',
    title: 'Quyền riêng tư',
  },
} as const;

type Props = {
  readonly onValueChange: (value: boolean) => void;
  readonly setting: keyof typeof settings;
  readonly value: boolean;
};

export function SettingsSwitchCard({ onValueChange, setting, value }: Props) {
  const { colors, fonts, layout } = useTheme();
  const { description, help, icon, label, title } = settings[setting];
  return (
    <SettingsPanel description={description} icon={icon} title={title}>
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          { gap: 12, marginBottom: 3, marginTop: 8, minHeight: 44 },
        ]}
      >
        <Text
          style={[
            layout.flex_1,
            fonts.ink,
            fonts.weight_700,
            { fontSize: 16, lineHeight: 20, minWidth: 0 },
          ]}
        >
          {label}
        </Text>
        <Switch
          accessibilityLabel={label}
          accessibilityRole="switch"
          accessibilityState={{ checked: value }}
          ios_backgroundColor={colors.fieldBorder}
          onValueChange={onValueChange}
          style={{ flexShrink: 0 }}
          thumbColor={colors.white}
          trackColor={{ false: colors.fieldBorder, true: colors.primary }}
          value={value}
        />
      </View>
      <Text style={[fonts.inkMuted, { fontSize: 13, lineHeight: 18 }]}>
        {help}
      </Text>
    </SettingsPanel>
  );
}
