import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import { UserAvatar } from '@/components/atoms/UserAvatar';

import { SettingsPanel } from './SettingsPanel';

type Props = {
  readonly displayName: string;
  readonly email: string;
  readonly isUpdatingPhoto: boolean;
  readonly onChangePassword: () => void;
  readonly onChangePhoto: () => void;
  readonly onDeletePhoto: () => void;
  readonly photoUrl?: null | string;
};

export function UserProfileCard({
  displayName,
  email,
  isUpdatingPhoto,
  onChangePassword,
  onChangePhoto,
  onDeletePhoto,
  photoUrl = undefined,
}: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const canDelete = Boolean(photoUrl) && !isUpdatingPhoto;
  return (
    <SettingsPanel
      description="Tên và ảnh đại diện của bạn hiển thị trên bảng xếp hạng trò chơi."
      highlighted
      icon="account"
      title="Hồ sơ"
    >
      <View
        style={[
          layout.itemsCenter,
          { gap: 6, marginBottom: 14, paddingTop: 3 },
        ]}
      >
        <View
          style={[
            backgrounds.white,
            {
              borderColor: colors.blueBorder,
              borderRadius: 64,
              borderWidth: 2,
              padding: 3,
            },
          ]}
        >
          <UserAvatar
            backgroundColor={colors.blueTint}
            photoUrl={photoUrl}
            size={110}
          />
        </View>
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyCenter,
            layout.wrap,
            { gap: 8 },
          ]}
        >
          <TouchableOpacity
            accessibilityLabel="Đổi ảnh đại diện"
            accessibilityRole="button"
            accessibilityState={{
              busy: isUpdatingPhoto,
              disabled: isUpdatingPhoto,
            }}
            disabled={isUpdatingPhoto}
            onPress={onChangePhoto}
            style={[
              layout.row,
              layout.itemsCenter,
              layout.justifyCenter,
              {
                borderColor: colors.primary,
                borderRadius: 10,
                borderWidth: 1,
                gap: 9,
                minHeight: 38,
                paddingHorizontal: 16,
              },
            ]}
          >
            {isUpdatingPhoto ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <StudyIcon name="camera" size={19} />
            )}
            <Text
              style={[fonts.weight_700, fonts.blueAccent, { fontSize: 15 }]}
            >
              Đổi ảnh
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityLabel="Xóa ảnh đại diện"
            accessibilityRole="button"
            accessibilityState={{ disabled: !canDelete }}
            disabled={!canDelete}
            onPress={onDeletePhoto}
            style={[
              layout.itemsCenter,
              layout.justifyCenter,
              backgrounds.redTint,
              {
                borderColor: colors.redBorder,
                borderRadius: 10,
                borderWidth: 1,
                minHeight: 38,
                width: 48,
              },
              !canDelete && { opacity: 0.45 },
            ]}
          >
            <StudyIcon color={colors.streakRed} name="trash" size={19} />
          </TouchableOpacity>
        </View>
        <Text
          style={[
            fonts.alignCenter,
            fonts.inkMuted,
            { fontSize: 12, lineHeight: 16 },
          ]}
        >
          JPG, PNG hoặc WebP. Ảnh sẽ được cắt vuông tự động.
        </Text>
      </View>
      <View style={{ gap: 11 }}>
        {[
          { label: 'Tên hiển thị', value: displayName },
          { label: 'Email', value: maskedEmail(email) },
        ].map(({ label, value }) => (
          <View key={label} style={{ gap: 4 }}>
            <Text
              style={[
                fonts.inkNavy,
                fonts.weight_700,
                { fontSize: 15, lineHeight: 19 },
              ]}
            >
              {label}
            </Text>
            <View
              style={[
                layout.justifyCenter,
                backgrounds.primaryLight,
                {
                  borderColor: colors.fieldBorder,
                  borderRadius: 9,
                  borderWidth: 1,
                  minHeight: 37,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                },
              ]}
            >
              <Text style={[fonts.inkNavy, { fontSize: 15, lineHeight: 20 }]}>
                {value}
              </Text>
            </View>
          </View>
        ))}
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onChangePassword}
          style={[
            layout.row,
            layout.itemsCenter,
            backgrounds.blueTint,
            { borderRadius: 9, gap: 12, minHeight: 43, paddingHorizontal: 14 },
          ]}
        >
          <StudyIcon name="key" size={21} />
          <Text
            style={[
              layout.flex_1,
              fonts.inkNavy,
              fonts.weight_700,
              { fontSize: 15 },
            ]}
          >
            Đổi mật khẩu
          </Text>
          <StudyIcon color={colors.primaryAction} name="chevron" size={16} />
        </TouchableOpacity>
      </View>
    </SettingsPanel>
  );
}

function maskedEmail(email: string) {
  const at = email.lastIndexOf('@');
  if (at < 1) return '—';
  return email[0] + '***' + email.slice(at);
}
