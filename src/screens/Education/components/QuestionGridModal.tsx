import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { hs, ms, useTheme, vs } from '@/theme';

import PopupCloseIcon from '@/components/atoms/PopupCloseIcon';
import { DialogFrame } from '@/components/molecules/DialogFrame';

export interface QuestionGridItem {
  id: string | number;
  index?: number | string;
  isAnswered?: boolean;
  isBookmarked?: boolean;
  isCurrent?: boolean;
  isCorrect?: boolean;
  requiresManualReview?: boolean;
}

export interface QuestionGridSection {
  key?: string;
  title: string;
  items: QuestionGridItem[];
}

export interface QuestionGridModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  items?: QuestionGridItem[];
  sections?: QuestionGridSection[];
  onSelectItem: (item: QuestionGridItem, index: number) => void;
  isReviewMode?: boolean;
  showLegend?: boolean;
  closeOnSelect?: boolean;
}

export const QuestionGridModal: React.FC<QuestionGridModalProps> = ({
  visible,
  onClose,
  title = 'Danh sách câu hỏi',
  subtitle,
  items,
  sections,
  onSelectItem,
  isReviewMode = false,
  showLegend = true,
  closeOnSelect = true,
}) => {
  const { colors } = useTheme();
  if (!visible) return;
  const handleItemPress = (item: QuestionGridItem, index: number) => {
    if (closeOnSelect) {
      onClose();
    }
    onSelectItem(item, index);
  };

  const legend = isReviewMode
    ? [
        { label: 'Đúng', color: colors.success },
        { label: 'Sai', color: colors.red500 },
        { label: 'Chưa trả lời', color: 'transparent', dashed: true },
      ]
    : [
        { label: 'Đã trả lời', color: colors.dialogAction },
        { label: 'Chưa trả lời', color: colors.gray50 },
        { label: 'Đang học', color: colors.accentLightBlue, outlined: true },
        { label: 'Đã đánh dấu', color: colors.warningText },
      ];
  const groups = sections?.length
    ? sections
    : [{ title: '', items: items ?? [] }];

  const renderGridItem = (item: QuestionGridItem, index: number) => {
    const label = item.index !== undefined ? item.index : index + 1;
    let bgColor: string = colors.gray50;
    let textColor: string = colors.dialogText;
    let borderColor: string = 'transparent';
    let borderWidth = 0;
    let borderStyle: 'dashed' | 'solid' = 'solid';

    if (isReviewMode) {
      if (item.requiresManualReview) {
        bgColor = colors.gray50;
        textColor = colors.dialogText;
      } else if (item.isAnswered) {
        bgColor = item.isCorrect ? colors.success : colors.red500;
        textColor = colors.onPrimary;
      } else {
        bgColor = 'transparent';
        textColor = colors.dialogText;
        borderColor = colors.gray200;
        borderWidth = 1;
        borderStyle = 'dashed';
      }
    } else {
      if (item.isCurrent) {
        bgColor = colors.accentLightBlue;
        textColor = colors.dialogText;
        borderWidth = 2;
        borderColor = colors.dialogAction;
      } else if (item.isAnswered) {
        bgColor = colors.dialogAction;
        textColor = colors.onPrimary;
      }
    }

    return (
      <TouchableOpacity
        key={String(item.id)}
        onPress={() => handleItemPress(item, index)}
        style={{
          width: ms(44),
          height: ms(44),
          borderRadius: ms(6),
          backgroundColor: bgColor,
          borderColor,
          borderWidth,
          borderStyle,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Text style={{ color: textColor, fontWeight: '700', fontSize: ms(16) }}>
          {label}
        </Text>
        {item.isBookmarked && (
          <View
            style={{
              position: 'absolute',
              top: -ms(4),
              right: -ms(4),
              width: ms(12),
              height: ms(12),
              borderRadius: ms(6),
              backgroundColor: colors.warningText,
              borderWidth: 2,
              borderColor: colors.onPrimary,
            }}
          />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <DialogFrame
      animationType="slide"
      onClose={onClose}
      shadeOpacity={0.5}
      panelStyle={{ width: '90%', borderRadius: ms(12), padding: ms(16) }}
      visible={visible}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: vs(16),
        }}
      >
        <Text
          style={{
            fontSize: ms(20),
            fontWeight: '800',
            color: colors.dialogText,
          }}
        >
          {title}
        </Text>
        <TouchableOpacity
          onPress={onClose}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={{
            position: 'absolute',
            right: 0,
            padding: ms(10),
            zIndex: 10,
          }}
        >
          <PopupCloseIcon />
        </TouchableOpacity>
      </View>

      {/* Grid content */}
      <ScrollView showsVerticalScrollIndicator={false}>
        {subtitle && (
          <Text
            style={{
              fontSize: ms(16),
              fontWeight: '700',
              color: colors.dialogText,
              marginBottom: vs(12),
            }}
          >
            {subtitle}
          </Text>
        )}

        {groups.map((sec, index) => (
          <View key={sec.key || sec.title || index}>
            {sec.title ? (
              <Text
                style={{
                  fontSize: ms(16),
                  fontWeight: '700',
                  color: colors.primaryAction,
                  marginBottom: vs(12),
                  borderLeftWidth: 3,
                  borderLeftColor: colors.dialogAction,
                  paddingLeft: hs(8),
                }}
              >
                {sec.title}
              </Text>
            ) : undefined}
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: ms(12),
                marginBottom: vs(24),
              }}
            >
              {sec.items.map((item, index) => renderGridItem(item, index))}
            </View>
          </View>
        ))}
      </ScrollView>

      {showLegend && (
        <View style={{ marginTop: vs(16), gap: vs(8) }}>
          {isReviewMode &&
          groups.some((group) =>
            group.items.some((item) => item.requiresManualReview),
          ) ? (
            <Text style={{ fontSize: ms(14), color: colors.dialogText }}>
              Ô xám: tự đối chiếu, không tính vào điểm tự động
            </Text>
          ) : undefined}
          {legend.map((entry) => (
            <View
              key={entry.label}
              style={{ flexDirection: 'row', alignItems: 'center', gap: hs(8) }}
            >
              <View
                style={[
                  {
                    width: ms(10),
                    height: ms(10),
                    borderRadius: ms(5),
                    backgroundColor: entry.color,
                  },
                  'dashed' in entry && {
                    width: ms(12),
                    height: ms(12),
                    borderRadius: ms(2),
                    borderWidth: 1,
                    borderColor: colors.gray200,
                    borderStyle: 'dashed',
                  },
                  'outlined' in entry && {
                    borderWidth: 1,
                    borderColor: colors.dialogAction,
                  },
                ]}
              />
              <Text
                style={{
                  fontSize: ms(14),
                  color: isReviewMode
                    ? colors.dialogText
                    : colors.primaryAction,
                  fontWeight: isReviewMode ? '500' : '600',
                }}
              >
                {entry.label}
              </Text>
            </View>
          ))}
        </View>
      )}
    </DialogFrame>
  );
};
