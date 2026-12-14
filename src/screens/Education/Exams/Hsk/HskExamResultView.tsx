import type { ExamResult } from '../../types';

import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { examRewardLabel } from '@/services/companions';
import { hasExamAnswer, isExamAnswerCorrect } from '@/services/exams/answers';
import { confirmedLearningResult } from '@/services/offline/sync';
import { useOffline } from '@/services/offline/useOffline';

import { PracticePanel } from '../../components/PracticeUI';
import {
  PracticeResultScreen,
  ReviewFilters,
} from '../../Skills/components/PracticeResultCard';

type Props = {
  readonly hskLevel: number;
  readonly onBack: () => void;
  readonly onRetake: () => void;
  readonly onReview: () => void;
  readonly result: ExamResult;
};

export function HskExamResultView({
  hskLevel,
  onBack,
  onRetake,
  onReview,
  result: initialResult,
}: Props) {
  useOffline();
  const result = confirmedLearningResult({
    ...initialResult,
  }) as unknown as ExamResult;
  const { backgrounds, fonts, layout } = useTheme();
  const [onlyMistakes, setOnlyMistakes] = useState(false);
  const questions = result.questions ?? [];
  const completed =
    questions.length > 0
      ? questions.filter((q) => hasExamAnswer(result.answers[q.id])).length
      : Object.values(result.answers).filter((value) => hasExamAnswer(value))
          .length;
  const graded =
    result.gradedCount ?? result.totalCount - (result.manualCount ?? 0);
  const sections = [
    { correct: result.listeningCorrect, id: 'LISTENING', title: 'Nghe' },
    { correct: result.readingCorrect, id: 'READING', title: 'Đọc' },
    { correct: result.writingCorrect ?? 0, id: 'WRITING', title: 'Viết' },
  ]
    .map((section) => {
      const entries = questions.filter((q) => q.type === section.id);
      const items = entries.filter(
        (q) =>
          !onlyMistakes ||
          (!q.requiresManualReview &&
            !isExamAnswerCorrect(q, result.answers[q.id])),
      );
      return {
        ...section,
        graded: entries.filter((q) => !q.requiresManualReview).length,
        items,
      };
    })
    .filter((section) => section.items.length > 0);
  const wrong = questions.filter(
    (q) =>
      !q.requiresManualReview && !isExamAnswerCorrect(q, result.answers[q.id]),
  ).length;
  const caption = [fonts.inkMuted, { fontSize: 15, lineHeight: 22 }];
  return (
    <PracticeResultScreen
      changeLabel="Chọn đề khác"
      completed={completed}
      filters={
        wrong > 0 ? (
          <ReviewFilters
            active={onlyMistakes}
            count={wrong}
            label="Sai hoặc bỏ trống"
            onChange={setOnlyMistakes}
            total={result.totalCount}
          />
        ) : undefined
      }
      items={sections}
      label="câu đã làm"
      onBackToSetup={onBack}
      onRetake={onRetake}
      renderItem={({ item }) => (
        <PracticePanel>
          <View style={[layout.row, layout.justifyBetween, layout.itemsCenter]}>
            <Text style={[fonts.inkNavy, fonts.weight_700, fonts.size_16]}>
              {item.title}
            </Text>
            <Text style={[fonts.primaryAction, fonts.weight_700]}>
              {item.graded
                ? `Đúng ${item.correct}/${item.graded}`
                : 'Tự đối chiếu'}
            </Text>
          </View>
          <View style={[layout.row, { flexWrap: 'wrap', gap: 8 }]}>
            {item.items.map((question) => {
              const answer = result.answers[question.id];
              const correct = isExamAnswerCorrect(question, answer);
              const answered = hasExamAnswer(answer);
              const manual = question.requiresManualReview;
              const label = answered
                ? manual
                  ? 'Tự đối chiếu'
                  : correct
                    ? 'Đúng'
                    : 'Sai'
                : 'Chưa trả lời';
              return (
                <View
                  accessibilityLabel={`Câu ${question.index}, ${label}`}
                  accessible
                  key={question.id}
                  style={[
                    layout.itemsCenter,
                    layout.justifyCenter,
                    {
                      borderRadius: 10,
                      minHeight: 36,
                      minWidth: 40,
                      padding: 6,
                    },
                    answered
                      ? manual
                        ? backgrounds.blueTint
                        : correct
                          ? backgrounds.greenTint
                          : backgrounds.orangeLight
                      : backgrounds.primaryLight,
                  ]}
                >
                  <Text
                    style={[
                      fonts.weight_700,
                      answered
                        ? manual
                          ? fonts.primaryAction
                          : correct
                            ? fonts.success
                            : fonts.red500
                        : fonts.inkMuted,
                    ]}
                  >
                    {question.index}
                  </Text>
                </View>
              );
            })}
          </View>
          <View style={[layout.row, { flexWrap: 'wrap', gap: 12 }]}>
            <Text style={fonts.success}>Đúng</Text>
            <Text style={fonts.red500}>Sai</Text>
            <Text style={fonts.inkMuted}>Chưa trả lời</Text>
            {item.items.some((q) => q.requiresManualReview) ? (
              <Text style={fonts.primaryAction}>Tự đối chiếu</Text>
            ) : undefined}
          </View>
        </PracticePanel>
      )}
      subtitle={result.date}
      summary={
        <>
          <Text style={[fonts.primaryAction, fonts.weight_700, fonts.size_16]}>
            {result.score === null || !graded
              ? 'Chưa chấm tự động'
              : `Đúng ${result.correctCount}/${graded} câu · ${result.score}%`}
          </Text>
          {result.spiritReward && !result.pendingSync ? (
            <Text
              style={[fonts.primaryAction, fonts.weight_700, fonts.size_16]}
            >
              {examRewardLabel(result.spiritReward)}
            </Text>
          ) : undefined}
          {result.localAttemptId ? (
            <Text style={caption}>
              {result.pendingSync
                ? 'Bài làm đã lưu trên máy. Điểm tạm tính đang chờ máy chủ xác nhận.'
                : 'Máy chủ đã chấm và lưu bài vào lịch sử.'}
            </Text>
          ) : undefined}
          {result.manualCount ? (
            <Text style={caption}>
              {result.manualCount} câu chưa chấm tự động, không tính vào điểm.
            </Text>
          ) : undefined}
          {questions.some((q) => q.type === 'WRITING') ? (
            <Text style={caption}>
              Phần Viết chỉ tính câu khớp đáp án mẫu, chưa chấm theo ý nghĩa.
            </Text>
          ) : undefined}
          <TouchableOpacity
            accessibilityRole="button"
            onPress={onReview}
            style={[
              backgrounds.blueTint,
              layout.justifyCenter,
              layout.itemsCenter,
              { borderRadius: 9, marginTop: 6, minHeight: 44, padding: 8 },
            ]}
          >
            <Text
              style={[fonts.weight_700, fonts.primaryAction, fonts.size_16]}
            >
              Xem lại chi tiết bài làm
            </Text>
          </TouchableOpacity>
        </>
      }
      title={`Kết quả thi HSK ${hskLevel}`}
      total={result.totalCount}
    />
  );
}
