import type { ChangePasswordDto } from '@/services/auth/types';
import type { PickedAvatar } from '@/services/files/api';

import { useScrollToTop } from '@react-navigation/native';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  type ScrollView,
  Text,
  TouchableOpacity,
  useAnimatedValue,
  View,
} from 'react-native';

import { useProfilePreference } from '@/hooks/useProfilePreference';
import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import ConfirmationDialog from '@/components/molecules/ConfirmationDialog';
import { AccountHeader } from '@/components/molecules/IllustratedTabHeader';
import { SafeScreen } from '@/components/templates';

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
import { DisplaySettingsCard } from './components/DisplaySettingsCard';
import { HskLevelSettingsCard } from './components/HskLevelSettingsCard';
import { PrivacySettingsCard } from './components/PrivacySettingsCard';
import { UserProfileCard } from './components/UserProfileCard';

const sectionGap = 13;
const compactHeader = { end: 145, height: 58, start: 90 };

export default function Profile({
  navigation,
}: RootScreenProps<Paths.Profile>) {
  const { backgrounds } = useTheme();
  return (
    <SafeScreen style={backgrounds.white}>
      <ProfileContent
        onLogout={() => {
          navigation.navigate(Paths.Login);
        }}
      />
    </SafeScreen>
  );
}

export function ProfileContent({
  onLogout = undefined,
}: {
  readonly onLogout?: () => void;
}) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const scroll = useRef<ScrollView>(null);
  const offset = useAnimatedValue(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const compactHeaderY = offset.interpolate({
    extrapolate: 'clamp',
    inputRange: [compactHeader.start, compactHeader.end],
    outputRange: [-compactHeader.height, 0],
  });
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

  const displayName =
    [profile?.fullName?.trim(), profile?.username?.trim()].find(Boolean) ??
    'Người dùng';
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
    <View style={[layout.flex_1, backgrounds.white, { overflow: 'hidden' }]}>
      <Animated.ScrollView
        contentContainerStyle={layout.itemsCenter}
        onLayout={({ nativeEvent }) => {
          setViewportHeight(nativeEvent.layout.height);
        }}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: offset } } }],
          { useNativeDriver: true },
        )}
        ref={scroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        style={backgrounds.white}
      >
        <AccountHeader page="profile" />
        <View
          style={[
            layout.fullWidth,
            { gap: sectionGap, maxWidth: 540, paddingHorizontal: 12 },
          ]}
        >
          <Text
            style={[
              fonts.inkMuted,
              { fontSize: 14, lineHeight: 20, paddingHorizontal: 8 },
            ]}
          >
            Quản lý hồ sơ và tùy chọn học tập của bạn.
          </Text>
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
          {/* At the end of the scroll, the HSK selector sits just under the compact title. */}
          <View
            style={{
              gap: sectionGap,
              minHeight: Math.max(
                0,
                viewportHeight - compactHeader.height - sectionGap,
              ),
            }}
          >
            <HskLevelSettingsCard
              currentLevel={currentHskLevel}
              isSaving={updateStudyGoalsMutation.isPending}
              onLevelChange={handleChangeHskLevel}
            />
            <DisplaySettingsCard
              setShowPinyin={setShowPinyin}
              showPinyin={showPinyin}
            />
            <PrivacySettingsCard
              anonymousActivity={anonymousActivity}
              setAnonymousActivity={setAnonymousActivity}
            />
            <View
              style={[
                layout.justifyCenter,
                { flexGrow: 1, paddingBottom: 24, paddingTop: 11 },
              ]}
            >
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
            </View>
          </View>
        </View>
        {showChangePassword ? (
          <ChangePasswordModal
            isSaving={changePasswordMutation.isPending}
            onClose={() => {
              setShowChangePassword(false);
            }}
            onSubmit={handleChangePassword}
          />
        ) : undefined}
      </Animated.ScrollView>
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
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          layout.absolute,
          layout.top0,
          layout.fullWidth,
          layout.justifyCenter,
          backgrounds.white,
          {
            height: compactHeader.height,
            transform: [{ translateY: compactHeaderY }],
          },
        ]}
      >
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[
            layout.fullWidth,
            fonts.inkNavy,
            fonts.weight_800,
            {
              alignSelf: 'center',
              fontSize: 24,
              letterSpacing: -0.5,
              maxWidth: 540,
              paddingHorizontal: 20,
            },
          ]}
        >
          Tài khoản người dùng
        </Text>
      </Animated.View>
    </View>
  );
}
