import type { ReadingPracticeQuestion } from '../../types';

import { useState } from 'react';
import { Text } from 'react-native';

import { useTheme } from '@/theme';

import {
  PracticeResultScreen,
  ReviewFilters,
} from '../components/PracticeResultCard';
import { PracticeReviewItem } from '../components/PracticeReviewItem';

export type ReadingSubmission = {
  readonly answers: Partial<Record<string, string>>;
  readonly correctCount: number;
  readonly durationInSeconds: number;
  readonly questions: ReadingPracticeQuestion[];
  readonly score: number;
  readonly totalCount: number;
};
type Props = Omit<ReadingSubmission, 'durationInSeconds'> & {
  readonly onBackToSetup: () => void;
  readonly onRetake: () => void;
};
export function ReadingPracticeResultView({
  answers,
  correctCount,
  onBackToSetup,
  onRetake,
  questions,
  score,
  totalCount,
}: Props) {
  const { fonts } = useTheme();
  const [reviewOnly, setReviewOnly] = useState(false);
  const completed = questions.filter((question) =>
    answers[question.id]?.trim(),
  ).length;
  const graded = questions.filter((question) => !question.requiresManualReview);
  const needsReview = graded.filter(
    (question) => answers[question.id] !== question.correctOptionId,
  );
  const manual = questions.length - graded.length;
  return (
    <PracticeResultScreen
      completed={completed}
      filters={
        needsReview.length > 0 ? (
          <ReviewFilters
            active={reviewOnly}
            count={needsReview.length}
            label="Sai hoặc bỏ trống"
            onChange={setReviewOnly}
            total={totalCount}
          />
        ) : undefined
      }
      items={reviewOnly ? needsReview : questions}
      label={manual ? 'mục đã làm' : 'câu đã làm'}
      onBackToSetup={onBackToSetup}
      onRetake={onRetake}
      renderItem={({ item }) => (
        <PracticeReviewItem answer={answers[item.id]} question={item} />
      )}
      subtitle="Luyện tập kỹ năng đọc"
      summary={
        <>
          {graded.length > 0 && (
            <Text
              style={[fonts.primaryAction, fonts.weight_700, fonts.size_16]}
            >
              Đúng {correctCount}/{graded.length} câu trắc nghiệm · {score}%
            </Text>
          )}
          <Text style={[fonts.inkMuted, { fontSize: 15, lineHeight: 22 }]}>
            {manual
              ? `${manual} mục tự luyện không chấm tự động.`
              : 'Xem lại bài làm và đối chiếu đáp án bên dưới.'}
          </Text>
        </>
      }
      title="Kết quả luyện đọc"
      total={totalCount}
    />
  );
}
