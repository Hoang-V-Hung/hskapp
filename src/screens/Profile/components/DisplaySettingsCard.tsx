import { SettingsPanel } from './SettingsPanel';
import { SettingsSwitchRow } from './SettingsSwitchRow';

type Props = {
  readonly setShowPinyin: (show: boolean) => void;
  readonly showPinyin: boolean;
};

export function DisplaySettingsCard({ setShowPinyin, showPinyin }: Props) {
  return (
    <SettingsPanel
      description="Chọn cách hiển thị bài học trên thiết bị này."
      icon="book"
      title="Hiển thị khi học"
    >
      <SettingsSwitchRow
        label="Hiện pinyin trong bài học"
        onValueChange={setShowPinyin}
        value={showPinyin}
      >
        Tắt để tập nhớ mặt chữ khi luyện tập. Khi cần xem cách đọc, chạm vào
        “Hiện pinyin” ngay trong bài.
      </SettingsSwitchRow>
    </SettingsPanel>
  );
}
