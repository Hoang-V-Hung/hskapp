import type {
  ExamQuestion,
  ListeningPracticeQuestion,
  ReadingPracticeQuestion,
} from '../types';

import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { ReadingPracticeImage } from '../Skills/Reading/ReadingPracticeImage';
export function PracticeChoices({
  onSelectOption,
  question,
  review = false,
  selectedOptionId,
  ungraded = question.requiresManualReview,
}: {
  readonly onSelectOption: (id: string, value: string) => void;
  readonly question:
    ExamQuestion | ListeningPracticeQuestion | ReadingPracticeQuestion;
  readonly review?: boolean;
  readonly selectedOptionId: string | undefined;
  readonly ungraded?: boolean;
}) {
  const { colors, fonts, layout } = useTheme();
  const group =
    question.type === 'GROUP_SELECT' ||
    question.type === 'GROUP_IMAGE' ||
    question.type === 'GROUP_VOCAB';
  const fullWidth =
    question.type !== 'VOCAB_SELECT' && question.type !== 'IMAGE_SELECT';
  return (
    <View style={[layout.row, { flexWrap: 'wrap', gap: 8 }]}>
      {question.options.map((option) => {
        const checked = selectedOptionId === option.id;
        const textColor = checked ? colors.white : colors.primaryAction;
        const withImage = group ? undefined : option.imageUrl;
        const pinyin = 'pinyin' in option ? option.pinyin : undefined;
        const correct =
          review && !ungraded && option.id === question.correctOptionId;
        const wrong = review && !ungraded && checked && !correct;
        return (
          <View
            key={option.id}
            style={[
              {
                backgroundColor: checked ? colors.blueTint : colors.white,
                borderColor: checked ? colors.primary : colors.fieldBorder,
                borderRadius: 10,
                borderWidth: 1,
                width: '48%',
              },
              fullWidth && { width: '100%' },
              correct && {
                backgroundColor: colors.greenTint,
                borderColor: colors.success,
              },
              wrong && {
                backgroundColor: colors.white,
                borderColor: colors.red500,
              },
              group && {
                backgroundColor: checked ? colors.primaryAction : colors.white,
                borderRadius: 22,
                width: 44,
              },
            ]}
          >
            {withImage ? (
              <ReadingPracticeImage
                accessibilityLabel={`Phóng to ảnh đáp án ${option.label || option.text} câu ${question.index}`}
                showHint={false}
                style={{ margin: 7 }}
                uri={withImage}
              />
            ) : undefined}
            <TouchableOpacity
              accessibilityLabel={`Đáp án ${option.label || option.text} câu ${question.index}`}
              accessibilityRole="radio"
              accessibilityState={{ checked, disabled: review }}
              disabled={review}
              onPress={() => {
                onSelectOption(question.id, option.id);
              }}
              style={[
                layout.row,
                layout.itemsCenter,
                { gap: 7, minHeight: 44, padding: 8 },
                group && layout.justifyCenter,
              ]}
            >
              {group ? (
                <Text
                  style={[
                    fonts.weight_700,
                    fonts.size_16,
                    { color: textColor },
                  ]}
                >
                  {option.label}
                </Text>
              ) : (
                <>
                  <View
                    style={[
                      layout.itemsCenter,
                      layout.justifyCenter,
                      {
                        backgroundColor: checked
                          ? colors.primaryAction
                          : colors.primaryLight,
                        borderRadius: 12,
                        height: 24,
                        minWidth: 24,
                      },
                    ]}
                  >
                    <Text style={[fonts.weight_700, { color: textColor }]}>
                      {option.label || (checked ? '✓' : '')}
                    </Text>
                  </View>
                  <View style={layout.flex_1}>
                    {pinyin ? (
                      <Text style={[fonts.inkMuted, { fontSize: 13 }]}>
                        {pinyin}
                      </Text>
                    ) : undefined}
                    <Text
                      style={[
                        fonts.inkNavy,
                        fonts.weight_600,
                        { fontSize: 13 },
                        option.text && { fontSize: 17 },
                      ]}
                    >
                      {option.text ??
                        (option.imageUrl ? 'Chọn đáp án' : option.label)}
                    </Text>
                  </View>
                </>
              )}
            </TouchableOpacity>
            {review && (checked || correct) ? (
              <Text
                style={[
                  fonts.weight_700,
                  { paddingBottom: 9, paddingHorizontal: 10 },
                  correct
                    ? fonts.success
                    : wrong
                      ? fonts.red500
                      : fonts.primaryAction,
                ]}
              >
                {correct
                  ? checked
                    ? 'Bạn chọn · Đúng'
                    : 'Đáp án đúng'
                  : 'Bạn chọn'}
              </Text>
            ) : undefined}
          </View>
        );
      })}
    </View>
  );
}
export function PracticeInput({
  answer,
  label,
  onChange,
  placeholder,
}: {
  readonly answer: string;
  readonly label: string;
  readonly onChange: (value: string) => void;
  readonly placeholder: string;
}) {
  const { colors, fonts } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      accessibilityLabel={label}
      autoCapitalize="none"
      autoCorrect={false}
      multiline
      onBlur={() => {
        setFocused(false);
      }}
      onChangeText={(value) => {
        onChange(value);
      }}
      onFocus={() => {
        setFocused(true);
      }}
      placeholder={placeholder}
      placeholderTextColor={colors.inkMuted}
      style={[
        fonts.inkNavy,
        {
          borderColor: focused ? colors.primary : colors.fieldBorder,
          borderRadius: 11,
          borderWidth: 1,
          fontSize: 15,
          lineHeight: 22,
          minHeight: 96,
          padding: 12,
        },
      ]}
      textAlignVertical="top"
      value={answer}
    />
  );
}
