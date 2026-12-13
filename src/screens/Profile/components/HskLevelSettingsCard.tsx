import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

import { SettingsPanel } from './SettingsPanel';

type Props = {
  readonly currentLevel: number;
  readonly isSaving?: boolean;
  readonly onLevelChange: (level: number) => void;
};

const levels = [1, 2, 3, 4, 5, 6];
type Step = 'closed' | 'picker' | number;

export function HskLevelSettingsCard({
  currentLevel,
  isSaving = false,
  onLevelChange,
}: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const [step, setStep] = useState<Step>('closed');
  const close = () => {
    setStep('closed');
  };
  return (
    <>
      <SettingsPanel icon="graduation" title="Thay đổi trình độ HSK">
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyBetween,
            { gap: 8, marginTop: 4 },
          ]}
        >
          <Text
            style={[
              layout.flex_1,
              fonts.inkMuted,
              { fontSize: 14, lineHeight: 19 },
            ]}
          >
            Trình độ HSK hiện tại của bạn
          </Text>
          <TouchableOpacity
            accessibilityLabel={`Chọn trình độ, HSK ${currentLevel}`}
            accessibilityRole="button"
            accessibilityState={{ busy: isSaving, disabled: isSaving }}
            disabled={isSaving}
            hitSlop={4}
            onPress={() => {
              setStep('picker');
            }}
            style={[
              layout.row,
              layout.itemsCenter,
              layout.justifyCenter,
              {
                borderColor: colors.primary,
                borderRadius: 15,
                borderWidth: 1,
                gap: 7,
                minHeight: 36,
                paddingHorizontal: 12,
              },
            ]}
          >
            <Text style={[fonts.inkNavy, fonts.weight_700, { fontSize: 15 }]}>
              HSK {currentLevel}
            </Text>
            {isSaving ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <StudyIcon
                color={colors.primaryAction}
                name="chevron"
                size={15}
              />
            )}
          </TouchableOpacity>
        </View>
      </SettingsPanel>
      {step !== 'closed' && (
        <Modal animationType="fade" onRequestClose={close} transparent visible>
          <View
            style={[
              layout.flex_1,
              layout.itemsCenter,
              layout.justifyCenter,
              backgrounds.popupShade,
            ]}
          >
            <Pressable
              accessible={false}
              onPress={close}
              style={[layout.absolute, layout.fullWidth, layout.fullHeight]}
            />
            <View
              accessibilityViewIsModal
              style={[
                backgrounds.white,
                {
                  borderRadius: 17,
                  maxHeight: '88%',
                  maxWidth: 365,
                  overflow: 'hidden',
                  width: '82%',
                },
              ]}
            >
              <ScrollView
                bounces={false}
                contentContainerStyle={{ padding: 16 }}
              >
                {step === 'picker' ? (
                  <>
                    <View
                      style={[
                        layout.row,
                        layout.itemsCenter,
                        { gap: 12, marginBottom: 10, paddingLeft: 3 },
                      ]}
                    >
                      <StudyIcon
                        color={colors.primary}
                        name="graduation"
                        size={30}
                      />
                      <Text
                        accessibilityRole="header"
                        style={[
                          layout.flex_1,
                          fonts.inkNavy,
                          fonts.weight_800,
                          { fontSize: 19 },
                        ]}
                      >
                        Chọn trình độ
                      </Text>
                      <TouchableOpacity
                        accessibilityLabel="Đóng"
                        accessibilityRole="button"
                        hitSlop={6}
                        onPress={close}
                        style={[
                          layout.itemsCenter,
                          layout.justifyCenter,
                          { height: 34, width: 34 },
                        ]}
                      >
                        <StudyIcon
                          color={colors.inkNavy}
                          name="close"
                          size={21}
                        />
                      </TouchableOpacity>
                    </View>
                    <View accessibilityRole="radiogroup">
                      {levels.map((level) => {
                        const active = currentLevel === level;
                        return (
                          <TouchableOpacity
                            accessibilityLabel={`HSK ${level}`}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: active }}
                            key={level}
                            onPress={() => {
                              setStep(active ? 'closed' : level);
                            }}
                            style={[
                              layout.row,
                              layout.itemsCenter,
                              layout.justifyBetween,
                              {
                                minHeight: 44,
                                paddingHorizontal: 15,
                                paddingVertical: 7,
                              },
                              level !== levels.length &&
                                !active &&
                                level + 1 !== currentLevel && {
                                  borderBottomWidth: 1,
                                  borderColor: colors.panelBorder,
                                },
                              active && [
                                backgrounds.blueTint,
                                { borderRadius: 12 },
                              ],
                            ]}
                          >
                            <Text
                              style={[
                                fonts.inkNavy,
                                { fontSize: 16 },
                                active && fonts.weight_700,
                              ]}
                            >
                              HSK {level}
                            </Text>
                            <View
                              style={[
                                layout.itemsCenter,
                                layout.justifyCenter,
                                {
                                  borderColor: colors.outline,
                                  borderRadius: 11,
                                  borderWidth: 1.5,
                                  height: 21,
                                  width: 21,
                                },
                                active && [
                                  backgrounds.primary,
                                  { borderColor: colors.primary },
                                ],
                              ]}
                            >
                              {active ? (
                                <StudyIcon
                                  color={colors.white}
                                  name="check"
                                  size={16}
                                />
                              ) : undefined}
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </>
                ) : (
                  <View style={layout.itemsCenter}>
                    <View
                      style={[
                        layout.itemsCenter,
                        layout.justifyCenter,
                        backgrounds.blueTint,
                        { borderRadius: 36, height: 72, width: 72 },
                      ]}
                    >
                      <StudyIcon name="levelChange" size={51} />
                      <View style={layout.absolute}>
                        <StudyIcon name="graduation" size={23} />
                      </View>
                    </View>
                    <Text
                      accessibilityRole="header"
                      style={[
                        fonts.alignCenter,
                        fonts.inkNavy,
                        fonts.weight_800,
                        {
                          fontSize: 20,
                          lineHeight: 25,
                          marginBottom: 20,
                          marginTop: 12,
                        },
                      ]}
                    >
                      Chuyển trình độ của bạn sang HSK {step}?
                    </Text>
                    <View style={[layout.fullWidth, layout.row, { gap: 12 }]}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={close}
                        style={[
                          layout.flex_1,
                          layout.itemsCenter,
                          layout.justifyCenter,
                          {
                            borderColor: colors.fieldBorder,
                            borderRadius: 12,
                            borderWidth: 1,
                            minHeight: 44,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            fonts.primaryAction,
                            fonts.weight_700,
                            fonts.size_16,
                          ]}
                        >
                          Hủy
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        disabled={isSaving}
                        onPress={() => {
                          close();
                          onLevelChange(step);
                        }}
                        style={[
                          layout.flex_1,
                          layout.itemsCenter,
                          layout.justifyCenter,
                          backgrounds.primaryAction,
                          { borderRadius: 12, minHeight: 44 },
                        ]}
                      >
                        <Text
                          style={[fonts.white, fonts.weight_700, fonts.size_16]}
                        >
                          Xác nhận
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}
