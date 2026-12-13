import type { PkAnswer, PkQuestion } from '@/services/game/pkMatchmaking';

import { useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

import { AppAlert } from '@/services/feedback/appAlert';

type Props = {
  readonly answer?: PkAnswer;
  readonly canAnswer: boolean;
  readonly onAnswer: (questionId: number, optionId: string) => Promise<void>;
  readonly question: PkQuestion;
  readonly questionNumber: number;
  readonly totalQuestions: number;
};

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function BattleQuestionCard({
  answer = undefined,
  canAnswer,
  onAnswer,
  question,
  questionNumber,
  totalQuestions,
}: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const [choice, setChoice] = useState<string>();
  const submitting = useRef(false);
  const disabled = !canAnswer || Boolean(answer) || choice !== undefined;
  const select = async (id: string) => {
    if (disabled || submitting.current) return;
    submitting.current = true;
    setChoice(id);
    try {
      await onAnswer(question.id, id);
    } catch (error) {
      submitting.current = false;
      setChoice(undefined);
      AppAlert.error(
        'Chưa nhận được đáp án',
        error instanceof Error ? error.message : 'Vui lòng thử lại.',
      );
    }
  };
  return (
    <>
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          { gap: 16, marginVertical: 3, paddingHorizontal: 7 },
        ]}
      >
        <Text style={[fonts.primary, fonts.weight_900, fonts.size_16]}>
          Câu {questionNumber}/{totalQuestions}
        </Text>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{
            max: totalQuestions,
            min: 0,
            now: questionNumber,
          }}
          style={[layout.flex_1, layout.row, { gap: 4 }]}
        >
          {Array.from({ length: totalQuestions }, (_, index) => (
            <View
              key={'question-' + String(index + 1)}
              style={[
                layout.flex_1,
                index < questionNumber
                  ? backgrounds.duelAqua
                  : backgrounds.practiceTrack,
                { borderRadius: 6, height: 10 },
              ]}
            />
          ))}
        </View>
      </View>
      <View
        style={[
          backgrounds.white,
          {
            borderColor: colors.panelBorder,
            borderRadius: 16,
            borderWidth: 1,
            padding: 12,
          },
        ]}
      >
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyCenter,
            { gap: 12 },
          ]}
        >
          <View style={[backgrounds.primary, { height: 2, width: 20 }]} />
          <Text
            style={[
              fonts.primary,
              fonts.weight_800,
              fonts.alignCenter,
              { flexShrink: 1, fontSize: 18 },
            ]}
          >
            {question.prompt || 'Chọn đáp án đúng'}
          </Text>
          <View style={[backgrounds.primary, { height: 2, width: 20 }]} />
        </View>
        <Text
          style={[
            fonts.inkNavy,
            fonts.alignCenter,
            fonts.weight_900,
            { fontSize: 34, marginTop: 4 },
          ]}
        >
          {question.hanzi}
        </Text>
        {question.pinyin ? (
          <Text
            style={[
              fonts.tabInactive,
              fonts.alignCenter,
              fonts.weight_700,
              { fontSize: 17, marginTop: 1 },
            ]}
          >
            {question.pinyin}
          </Text>
        ) : undefined}
        <View style={{ gap: 8, marginTop: 11 }}>
          {question.options.map((option, index) => {
            const selected = option.id === (answer ? answer.optionId : choice);
            const correct = answer?.correctOptionId === option.id;
            const wrong = Boolean(answer) && selected && !correct;
            const color = correct
              ? colors.success
              : wrong
                ? colors.red500
                : selected
                  ? colors.primary
                  : colors.panelBorder;
            const background = correct
              ? backgrounds.greenTint
              : wrong
                ? backgrounds.redTint
                : selected
                  ? backgrounds.blueTint
                  : backgrounds.white;
            return (
              <TouchableOpacity
                accessibilityLabel={[
                  letters[index],
                  option.text,
                  correct ? 'Đáp án đúng' : wrong ? 'Đáp án sai' : '',
                ]
                  .join(' ')
                  .trim()}
                accessibilityRole="button"
                accessibilityState={{ disabled, selected }}
                disabled={disabled}
                key={option.id}
                onPress={() => {
                  void select(option.id);
                }}
                style={[
                  layout.row,
                  layout.itemsCenter,
                  background,
                  {
                    borderColor: color,
                    borderRadius: 12,
                    borderWidth: 1,
                    gap: 13,
                    minHeight: 44,
                    paddingHorizontal: 11,
                    paddingVertical: 7,
                  },
                ]}
              >
                <View
                  style={[
                    layout.itemsCenter,
                    layout.justifyCenter,
                    selected || correct
                      ? backgrounds.white
                      : backgrounds.blueTint,
                    { borderRadius: 8, minHeight: 27, width: 38 },
                  ]}
                >
                  <Text
                    style={[fonts.inkNavy, fonts.weight_900, fonts.size_16]}
                  >
                    {letters[index]}
                  </Text>
                </View>
                <Text
                  style={[
                    layout.flex_1,
                    fonts.inkNavy,
                    fonts.weight_500,
                    { fontSize: 17 },
                  ]}
                >
                  {option.text}
                </Text>
                {correct || wrong ? (
                  <StudyIcon
                    color={color}
                    name={correct ? 'check' : 'close'}
                    size={18}
                  />
                ) : undefined}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </>
  );
}
