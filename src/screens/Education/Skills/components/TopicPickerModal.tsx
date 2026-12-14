import type { SkillType } from '../../types';

import { useState } from 'react';
import {
  ScrollView,
  StyleProp,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import { DialogFrame } from '@/components/molecules/DialogFrame';
import { skillInfo } from '@/components/molecules/skillInfo';

import { SectionTitle } from '../../components/LearningUI';

export type TopicPickerModalProps<T> = {
  readonly containerStyle?: StyleProp<ViewStyle>;
  readonly description?: string;
  readonly emptyMessage?: string;
  readonly getTopicDescription?: (topic: T) => string;
  readonly getTopicGroup?: (topic: T) => string;
  readonly getTopicKey?: (topic: T, index: number) => number | string;
  readonly getTopicLabel: (topic: T) => string;
  readonly isSelected: (topic: T) => boolean;
  readonly modalTitle?: string;
  readonly onSelectTopic: (topic: T) => void;
  readonly selectedDescription?: string;
  readonly selectedLabel: string;
  readonly skill: SkillType;
  readonly title?: string;
  readonly topics: T[];
};

export function TopicPickerModal<T>({
  containerStyle = undefined,
  description = undefined,
  emptyMessage = 'Chưa có bài luyện để chọn.',
  getTopicDescription = undefined,
  getTopicGroup = undefined,
  getTopicKey = undefined,
  getTopicLabel,
  isSelected,
  modalTitle = 'Chủ đề',
  onSelectTopic,
  selectedDescription = undefined,
  selectedLabel,
  skill,
  title = 'Chọn chủ đề / bài học',
  topics,
}: TopicPickerModalProps<T>) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const [showTopicModal, setShowTopicModal] = useState(false);
  const groups = new Map<string, { index: number; topic: T }[]>();
  for (const [index, topic] of topics.entries()) {
    const group = getTopicGroup?.(topic) ?? '';
    const items = groups.get(group) ?? [];
    items.push({ index, topic });
    groups.set(group, items);
  }

  return (
    <View style={containerStyle}>
      {title ? <SectionTitle compact title={title} /> : undefined}
      <TouchableOpacity
        accessibilityLabel={[title, selectedLabel, selectedDescription]
          .filter(Boolean)
          .join('. ')}
        accessibilityRole="button"
        accessibilityState={{ expanded: showTopicModal }}
        onPress={() => {
          setShowTopicModal(true);
        }}
        style={[
          layout.row,
          layout.itemsCenter,
          backgrounds.white,
          {
            borderColor: colors.panelBorder,
            borderRadius: 14,
            borderWidth: 1,
            elevation: 2,
            gap: 10,
            minHeight: 66,
            padding: 11,
            shadowColor: colors.inkNavy,
            shadowOffset: { height: 3, width: 0 },
            shadowOpacity: 0.06,
            shadowRadius: 6,
          },
        ]}
      >
        <View
          style={[
            layout.itemsCenter,
            layout.justifyCenter,
            backgrounds.blueTint,
            { borderRadius: 11, height: 42, width: 42 },
          ]}
        >
          <StudyIcon
            color={colors.studyBlue}
            name={skillInfo[skill].icon}
            size={23}
          />
        </View>
        <View style={[layout.flex_1, { gap: 3 }]}>
          <Text
            lineBreakStrategyIOS="standard"
            style={[
              fonts.inkNavy,
              fonts.weight_700,
              { fontSize: 14, lineHeight: 20 },
            ]}
            textBreakStrategy="balanced"
          >
            {selectedLabel}
          </Text>
          {selectedDescription ? (
            <Text
              lineBreakStrategyIOS="standard"
              style={[fonts.inkMuted, { fontSize: 13, lineHeight: 17 }]}
              textBreakStrategy="balanced"
            >
              {selectedDescription}
            </Text>
          ) : undefined}
        </View>
        <StudyIcon color={colors.studyBlue} name="down" size={20} />
      </TouchableOpacity>

      <DialogFrame
        onClose={() => {
          setShowTopicModal(false);
        }}
        overlayStyle={{ paddingHorizontal: 16, paddingVertical: 24 }}
        panelStyle={{
          borderRadius: 16,
          elevation: 5,
          paddingVertical: 12,
          shadowColor: colors.inkNavy,
          shadowOffset: { height: 4, width: 0 },
          shadowOpacity: 0.1,
          shadowRadius: 10,
          width: '100%',
        }}
        shadeOpacity={0.3}
        visible={showTopicModal}
      >
        <View
          style={{
            borderBottomColor: colors.dialogBorder,
            borderBottomWidth: 1,
            paddingBottom: 12,
            paddingHorizontal: 16,
          }}
        >
          <View
            style={{
              alignItems: 'center',
              flexDirection: 'row',
              gap: 12,
            }}
          >
            <Text
              style={{
                color: colors.dialogText,
                flex: 1,
                fontSize: 16,
                fontWeight: '700',
              }}
            >
              {modalTitle}
            </Text>
            <TouchableOpacity
              accessibilityLabel="Đóng danh sách bài luyện"
              accessibilityRole="button"
              onPress={() => {
                setShowTopicModal(false);
              }}
              style={{
                alignItems: 'center',
                height: 44,
                justifyContent: 'center',
                width: 44,
              }}
            >
              <Svg height={20} viewBox="0 0 24 24" width={20}>
                <Path
                  d="M6 6l12 12M18 6L6 18"
                  fill="none"
                  stroke={colors.studyBlue}
                  strokeLinecap="round"
                  strokeWidth="2"
                />
              </Svg>
            </TouchableOpacity>
          </View>
          {description ? (
            <Text
              style={{
                color: colors.dialogText,
                fontSize: 12,
                lineHeight: 18,
              }}
            >
              {description}
            </Text>
          ) : undefined}
        </View>
        <ScrollView
          contentContainerStyle={{
            paddingBottom: 4,
            paddingHorizontal: 8,
          }}
          showsVerticalScrollIndicator
        >
          {topics.length === 0 ? (
            <Text
              style={{
                color: colors.dialogText,
                fontSize: 14,
                lineHeight: 20,
                padding: 16,
              }}
            >
              {emptyMessage}
            </Text>
          ) : undefined}
          {[...groups].map(([group, items]) => (
            <View key={group}>
              {group ? (
                <Text
                  style={{
                    color: colors.dialogText,
                    fontSize: 14,
                    fontWeight: '700',
                    lineHeight: 20,
                    paddingBottom: 8,
                    paddingHorizontal: 8,
                    paddingTop: 16,
                  }}
                >
                  {group}
                </Text>
              ) : undefined}
              {items.map(({ index, topic }) => {
                const active = isSelected(topic);
                const key = getTopicKey ? getTopicKey(topic, index) : index;
                const topicDescription = getTopicDescription?.(topic);
                return (
                  <TouchableOpacity
                    accessibilityLabel={[getTopicLabel(topic), topicDescription]
                      .filter(Boolean)
                      .join('. ')}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    key={key}
                    onPress={() => {
                      onSelectTopic(topic);
                      setShowTopicModal(false);
                    }}
                    style={{
                      alignItems: 'center',
                      backgroundColor: active
                        ? colors.accentLightBlue
                        : 'transparent',
                      borderRadius: 12,
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      marginVertical: 4,
                      minHeight: 44,
                      paddingHorizontal: 8,
                      paddingVertical: 12,
                    }}
                  >
                    <View
                      style={{
                        flex: 1,
                        gap: 4,
                        marginRight: 12,
                        minWidth: 0,
                      }}
                    >
                      <Text
                        style={{
                          color: colors.dialogText,
                          fontSize: 14,
                          fontWeight: '600',
                          lineHeight: 20,
                        }}
                      >
                        {getTopicLabel(topic)}
                      </Text>
                      {topicDescription ? (
                        <Text
                          style={{
                            color: colors.dialogText,
                            fontSize: 12,
                            lineHeight: 18,
                          }}
                        >
                          {topicDescription}
                        </Text>
                      ) : undefined}
                    </View>
                    <View style={{ alignItems: 'center', width: 16 }}>
                      {active ? (
                        <Svg height={16} viewBox="0 0 24 24" width={16}>
                          <Path
                            d="M20 6L9 17l-5-5"
                            fill="none"
                            stroke={colors.studyBlue}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                          />
                        </Svg>
                      ) : undefined}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </ScrollView>
      </DialogFrame>
    </View>
  );
}

export default TopicPickerModal;
