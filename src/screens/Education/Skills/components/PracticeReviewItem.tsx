import type {
  ListeningPracticeQuestion,
  ReadingPracticeQuestion,
} from '../../types';

import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { PracticePanel } from '../../components/PracticeUI';
import { ReadingPracticeImage } from '../Reading/ReadingPracticeImage';
type Question = ListeningPracticeQuestion | ReadingPracticeQuestion;
export function PracticeReviewItem({
  answer = undefined,
  question,
}: {
  readonly answer?: string;
  readonly question: Question;
}) {
  const { backgrounds, fonts } = useTheme();
  const repeat = question.type === 'LISTEN_REPEAT';
  const correct = answer === question.correctOptionId;
  const reference = question.requiresManualReview
    ? 'referenceAnswer' in question
      ? question.referenceAnswer
      : undefined
    : answerLabel(question, question.correctOptionId);
  const sentence =
    'character' in question && question.character
      ? question.character
      : question.sentence;
  const instruction = question.instruction ?? sentence;
  const context =
    'contextImageUrl' in question ? question.contextImageUrl : undefined;
  return (
    <PracticePanel>
      <Text
        style={[
          fonts.inkNavy,
          fonts.size_16,
          fonts.weight_700,
          { lineHeight: 22 },
        ]}
      >
        Mục {question.index}
        {instruction ? `: ${instruction}` : ''}
      </Text>
      {context ? (
        <ReadingPracticeImage
          maxHeight={160}
          style={{ marginVertical: 0 }}
          uri={context}
        />
      ) : undefined}
      {(!question.requiresManualReview ||
        question.type === 'GUIDED_PRACTICE') &&
      question.imageUrl ? (
        <ReadingPracticeImage
          maxHeight={160}
          style={{ marginVertical: 0 }}
          uri={question.imageUrl}
        />
      ) : undefined}
      {sentence && sentence !== instruction ? (
        <Text style={[fonts.inkNavy, fonts.size_16]}>{sentence}</Text>
      ) : undefined}
      <Text
        selectable
        style={[fonts.inkMuted, { fontSize: 15, lineHeight: 21 }]}
      >
        {repeat ? (
          answer ? (
            'Đã luyện xong'
          ) : (
            'Chưa đánh dấu hoàn thành'
          )
        ) : (
          <>
            {!question.requiresManualReview && answer ? (
              <Text
                style={[
                  fonts.weight_700,
                  correct ? fonts.success : fonts.red500,
                ]}
              >
                {correct ? 'Đúng' : 'Sai'} ·{' '}
              </Text>
            ) : undefined}
            {answer ? 'Bạn trả lời: ' : ''}
            {answerLabel(question, answer)}
          </>
        )}
      </Text>
      {reference && (question.requiresManualReview || !correct) ? (
        <View
          style={[
            backgrounds.blueTint,
            { borderRadius: 9, gap: 5, padding: 11 },
          ]}
        >
          <Text style={[fonts.weight_700, fonts.primaryAction]}>
            {question.type === 'DICTATION'
              ? 'Đáp án đối chiếu theo thứ tự'
              : 'Đáp án đúng'}
          </Text>
          <Text
            selectable
            style={[fonts.inkNavy, { fontSize: 15, lineHeight: 23 }]}
          >
            {reference}
          </Text>
        </View>
      ) : undefined}
    </PracticePanel>
  );
}

function answerLabel(question: Question, answer?: string) {
  if (!answer?.trim()) return 'Chưa trả lời';
  if (question.type === 'DICTATION') return answer;
  const option = question.options.find((item) => item.id === answer);
  if (!option) return answer;
  return [option.label, option.text, option.pinyin].filter(Boolean).join(' · ');
}
