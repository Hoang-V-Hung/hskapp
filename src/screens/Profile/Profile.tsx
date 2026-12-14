import type { ChangePasswordDto } from '@/services/auth/types';
import type { PickedAvatar } from '@/services/files/api';

import { useScrollToTop } from '@react-navigation/native';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  type ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useProfilePreference } from '@/hooks/useProfilePreference';
import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import ConfirmationDialog from '@/components/molecules/ConfirmationDialog';
import { AccountSections } from '@/components/molecules/IllustratedTabHeader';
import { TabScrollView } from '@/components/templates/TabScrollView';

import { profileName } from '@/services/auth/displayName';
import {
  useChangePassword,
  useLogout,
  useProfile,
  useUpdateProfile,
  useUpdateStudyGoals,
} from '@/services/auth/useAuth';
import { AppAlert } from '@/services/feedback/appAlert';
import { filesApi } from '@/services/files/api';
import { getAuthSessionVersion } from '@/services/storage';

import { ChangePasswordModal } from './components/ChangePasswordModal';
import { HskLevelSettingsCard } from './components/HskLevelSettingsCard';
import { SettingsSwitchCard } from './components/SettingsSwitchCard';
import { UserProfileCard } from './components/UserProfileCard';

export function ProfileContent({
  onLogout = undefined,
}: {
  readonly onLogout?: () => void;
}) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const scroll = useRef<ScrollView>(null);
  useScrollToTop(scroll);
  const { data: profile } = useProfile();
  const updateProfileMutation = useUpdateProfile();
  const updateStudyGoalsMutation = useUpdateStudyGoals();
  const logoutMutation = useLogout();
  const changePasswordMutation = useChangePassword();
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false);
  const photoBusy = useRef(false);
  const hskBusy = useRef(false);

  const displayName = profileName(profile, 'Người dùng');
  const email = profile?.email ?? '';
  const currentHskLevel = profile?.currentHskLevel ?? 1;
  const [showPinyin, setShowPinyin] = useProfilePreference(
    profile?.id,
    'showPinyin',
  );
  const [anonymousActivity, setAnonymousActivity] = useProfilePreference(
    profile?.id,
    'anonymousActivity',
  );

  const handleChangeHskLevel = (newLevel: number) => {
    if (hskBusy.current || newLevel === currentHskLevel) return;
    hskBusy.current = true;

    updateStudyGoalsMutation.mutate(
      { currentHskLevel: newLevel },
      {
        onError: (error) => {
          AppAlert.error(
            'Lỗi',
            error instanceof Error
              ? error.message
              : 'Không thể cập nhật trình độ HSK. Vui lòng thử lại sau.',
          );
        },
        onSettled: () => {
          hskBusy.current = false;
        },
        onSuccess: (updated) => {
          AppAlert.success(
            'Thành công',
            `Đã cập nhật trình độ học sang HSK ${updated.currentHskLevel ?? newLevel}!`,
          );
        },
      },
    );
  };

  const handleChangePhoto = async () => {
    if (photoBusy.current) return;
    photoBusy.current = true;
    setIsUpdatingPhoto(true);
    const version = getAuthSessionVersion();
    let image: null | PickedAvatar | undefined;
    try {
      image = await filesApi.pickAvatar();
      if (!image || version !== getAuthSessionVersion()) return;
      const uploaded = await filesApi.uploadAvatar(image);
      if (version !== getAuthSessionVersion()) return;
      await updateProfileMutation.mutateAsync({ photo: { id: uploaded.id } });
    } catch (error) {
      if (version === getAuthSessionVersion())
        AppAlert.error(
          'Không thể đổi ảnh',
          error instanceof Error ? error.message : 'Vui lòng thử lại sau.',
        );
    } finally {
      if (image) filesApi.releaseAvatar(image.uri);
      photoBusy.current = false;
      setIsUpdatingPhoto(false);
    }
  };

  const handleDeletePhoto = () => {
    if (isUpdatingPhoto || updateProfileMutation.isPending || !profile?.photo)
      return;
    updateProfileMutation.mutate(
      // The profile API requires an explicit null to remove the uploaded photo.
      // eslint-disable-next-line unicorn/no-null
      { photo: null },
      {
        onError: () => {
          AppAlert.error(
            'Không thể xóa ảnh',
            'Vui lòng kiểm tra kết nối và thử lại.',
          );
        },
      },
    );
  };

  const closeLogout = () => {
    setShowLogout(false);
  };

  const confirmLogout = () => {
    closeLogout();
    if (logoutMutation.isPending) return;
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        onLogout?.();
      },
    });
  };

  const handleChangePassword = async (dto: ChangePasswordDto) => {
    await changePasswordMutation.mutateAsync(dto);
    setShowChangePassword(false);
    AppAlert.success(
      'Đổi mật khẩu thành công',
      'Mật khẩu đã được cập nhật. Hãy dùng mật khẩu mới cho lần đăng nhập tiếp theo.',
    );
  };

  return (
    <View style={[layout.flex_1, backgrounds.white]}>
      <TabScrollView paddingBottom={24} ref={scroll}>
        <AccountSections page="profile">
          <UserProfileCard
            displayName={displayName}
            email={email}
            isUpdatingPhoto={isUpdatingPhoto || updateProfileMutation.isPending}
            onChangePassword={() => {
              setShowChangePassword(true);
            }}
            onChangePhoto={() => {
              void handleChangePhoto();
            }}
            onDeletePhoto={handleDeletePhoto}
            photoUrl={profile?.photo?.path}
          />
          <HskLevelSettingsCard
            currentLevel={currentHskLevel}
            isSaving={updateStudyGoalsMutation.isPending}
            onLevelChange={handleChangeHskLevel}
          />
          <SettingsSwitchCard
            onValueChange={setShowPinyin}
            setting="display"
            value={showPinyin}
          />
          <SettingsSwitchCard
            onValueChange={setAnonymousActivity}
            setting="privacy"
            value={anonymousActivity}
          />
          <TouchableOpacity
            accessibilityLabel="Đăng xuất"
            accessibilityRole="button"
            accessibilityState={{
              busy: logoutMutation.isPending,
              disabled: logoutMutation.isPending,
            }}
            disabled={logoutMutation.isPending}
            onPress={() => {
              setShowLogout(true);
            }}
            style={[
              layout.fullWidth,
              layout.row,
              layout.itemsCenter,
              layout.justifyCenter,
              backgrounds.primaryAction,
              {
                borderRadius: 15,
                gap: 10,
                marginTop: 11,
                minHeight: 50,
                paddingHorizontal: 16,
                paddingVertical: 12,
              },
            ]}
          >
            {logoutMutation.isPending ? (
              <ActivityIndicator color={colors.white} size="small" />
            ) : (
              <StudyIcon color={colors.white} name="logout" size={21} />
            )}
            <Text style={[fonts.white, fonts.weight_700, fonts.size_16]}>
              Đăng xuất
            </Text>
          </TouchableOpacity>
        </AccountSections>
        {showChangePassword ? (
          <ChangePasswordModal
            isSaving={changePasswordMutation.isPending}
            onClose={() => {
              setShowChangePassword(false);
            }}
            onSubmit={handleChangePassword}
          />
        ) : undefined}
      </TabScrollView>
      {showLogout ? (
        <ConfirmationDialog
          buttons={[
            { onPress: closeLogout, secondary: true, text: 'Hủy' },
            { onPress: confirmLogout, text: 'Đăng xuất' },
          ]}
          message="Bạn sẽ cần đăng nhập lại để tiếp tục học trên thiết bị này."
          onClose={closeLogout}
          title="Đăng xuất khỏi tài khoản?"
          visible
        />
      ) : undefined}
    </View>
  );
}

export default ProfileContent;
