import { SettingsPanel } from './SettingsPanel';
import { SettingsSwitchRow } from './SettingsSwitchRow';

type Props = {
  readonly anonymousActivity: boolean;
  readonly setAnonymousActivity: (anonymous: boolean) => void;
};

export function PrivacySettingsCard({
  anonymousActivity,
  setAnonymousActivity,
}: Props) {
  return (
    <SettingsPanel
      description="Kiểm soát thông tin hiển thị trên trang chủ."
      icon="shield"
      title="Quyền riêng tư"
    >
      <SettingsSwitchRow
        label="Hiển thị hoạt động ẩn danh trên trang chủ"
        onValueChange={setAnonymousActivity}
        value={anonymousActivity}
      >
        Khi bật, bảng xếp hạng trên trang chủ sẽ ẩn tên và ảnh của bạn trên
        thiết bị này. Người khác vẫn thấy hồ sơ của bạn trên thiết bị của họ.
      </SettingsSwitchRow>
    </SettingsPanel>
  );
}
