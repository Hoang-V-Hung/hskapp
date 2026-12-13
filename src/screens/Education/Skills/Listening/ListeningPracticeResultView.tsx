import type { ListeningPracticeQuestion } from '../../types';

import { Text } from 'react-native';

import { useTheme } from '@/theme';

import { PracticeResultScreen } from '../components/PracticeResultCard';
import { PracticeReviewItem } from '../components/PracticeReviewItem';

export type ListeningSubmission = {
  readonly answers: Record<string, string>;
  readonly completedCount: number;
  readonly correctCount: number;
  readonly durationInSeconds: number;
  readonly gradedCount: number;
  readonly manualCount: number;
  readonly questions: ListeningPracticeQuestion[];
  readonly score: null | number;
  readonly totalCount: number;
};

type Props = Omit<ListeningSubmission, 'durationInSeconds'> & {
  readonly onBackToSetup: () => void;
  readonly onRetake: () => void;
};

export function ListeningPracticeResultView({
  answers,
  completedCount,
  correctCount,
  gradedCount,
  manualCount,
  onBackToSetup,
  onRetake,
  questions,
  score,
  totalCount,
}: Props) {
  const { fonts } = useTheme();
  const hasRepeat = questions.some(
    (question) => question.type === 'LISTEN_REPEAT',
  );
  return (
    <PracticeResultScreen
      completed={completedCount}
      items={questions}
      label="mục đã làm"
      onBackToSetup={onBackToSetup}
      onRetake={onRetake}
      renderItem={({ item }) => (
        <PracticeReviewItem answer={answers[item.id]} question={item} />
      )}
      subtitle="Luyện tập kỹ năng nghe"
      summary={
        <>
          {score !== null && gradedCount > 0 ? (
            <Text
              style={[fonts.primaryAction, fonts.weight_700, fonts.size_16]}
            >
              Đúng {correctCount}/{gradedCount} câu trắc nghiệm · {score}%
            </Text>
          ) : undefined}
          <Text style={[fonts.inkMuted, { fontSize: 15, lineHeight: 23 }]}>
            Xem lại bài làm và đối chiếu đáp án bên dưới.
            {hasRepeat
              ? '\nPhần đọc lại tự luyện không chấm tự động.'
              : manualCount > 0
                ? '\nCác mục tự luyện không được chấm tự động.'
                : ''}
          </Text>
        </>
      }
      title="Kết quả luyện nghe"
      total={totalCount}
    />
  );
}
