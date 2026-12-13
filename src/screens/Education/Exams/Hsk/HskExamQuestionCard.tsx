import type { ExamQuestion } from '../../types';

import { memo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import {
  hasExamAnswer,
  hasExamAnswerKey,
  isExamAnswerCorrect,
} from '@/services/exams/answers';

import {
  PracticeChoices,
  PracticeInput,
} from '../../components/PracticeAnswers';
import { PracticeBookmarkButton } from '../../components/PracticeBookmarkButton';
import {
  PracticeImageHint,
  PracticePanel,
  PracticeQuestionRow,
} from '../../components/PracticeUI';
import { QuestionAudioPlayer } from '../../components/QuestionAudioPlayer';
import { ReadingPracticeImage } from '../../Skills/Reading/ReadingPracticeImage';

type Props = {
  readonly bookmarked: boolean | undefined;
  readonly isReviewMode: boolean | undefined;
  readonly onSelectOption: (id: string, value: string) => void;
  readonly onToggleBookmark: (id: string) => void;
  readonly question: ExamQuestion;
  readonly selectedOptionId: string | undefined;
  readonly showAudio: boolean;
};

const section = { LISTENING: 'Nghe', READING: 'Đọc', WRITING: 'Viết' };

export const HskExamQuestionCard = memo(function HskExamQuestionCard({
  bookmarked = false,
  isReviewMode = false,
  onSelectOption,
  onToggleBookmark,
  question,
  selectedOptionId = undefined,
  showAudio = true,
}: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const {
    audioUrl,
    id,
    imageUrl,
    index,
    requiresManualReview,
    text,
    type,
    writing,
  } = question;
  const answered = hasExamAnswer(selectedOptionId);
  const correct = isExamAnswerCorrect(question, selectedOptionId);
  const manual = Boolean(requiresManualReview) || !hasExamAnswerKey(question);
  const isWriting = type === 'WRITING';
  const status = answered
    ? manual
      ? 'Tự đối chiếu'
      : correct
        ? isWriting
          ? 'Khớp đáp án mẫu'
          : 'Đúng'
        : isWriting
          ? 'Chưa khớp đáp án mẫu'
          : 'Sai'
    : 'Chưa trả lời';
  const caption = [fonts.inkMuted, { fontSize: 15, lineHeight: 22 }];
  const heading = [
    fonts.inkNavy,
    fonts.size_16,
    fonts.weight_700,
    { lineHeight: 23 },
  ];

  return (
    <PracticePanel>
      <PracticeQuestionRow
        action={
          isReviewMode ? (
            <Text
              style={[
                fonts.weight_700,
                { flexShrink: 1, marginRight: 8 },
                manual || !answered
                  ? fonts.inkMuted
                  : correct
                    ? fonts.success
                    : fonts.red500,
              ]}
            >
              {status}
            </Text>
          ) : (
            <PracticeBookmarkButton
              index={index}
              onPress={() => {
                onToggleBookmark(id);
              }}
              selected={bookmarked}
            />
          )
        }
        index={index}
      >
        <Text style={[layout.flex_1, fonts.primaryAction, fonts.weight_700]}>
          {section[type]}
        </Text>
      </PracticeQuestionRow>
      {type === 'LISTENING' && showAudio && audioUrl ? (
        <QuestionAudioPlayer
          label={`câu ${index}`}
          prominent
          seekable
          url={audioUrl}
        />
      ) : undefined}
      {text ? <Text style={heading}>{text}</Text> : undefined}
      {imageUrl ? (
        <ReadingPracticeImage
          hint={<PracticeImageHint />}
          key={imageUrl}
          style={{ marginVertical: 0 }}
          uri={imageUrl}
        />
      ) : undefined}
      {isWriting ? (
        <>
          {writing?.instruction !== text || !text ? (
            <Text style={heading}>
              {writing?.instruction ?? 'Viết câu trả lời bằng chữ Hán'}
            </Text>
          ) : undefined}
          {writing?.pinyin ? (
            <Text style={caption}>Phiên âm: {writing.pinyin}</Text>
          ) : undefined}
          {writing?.hint ? (
            <Text style={caption}>Gợi ý: {writing.hint}</Text>
          ) : undefined}
          {writing?.keyword ? (
            <Text style={caption}>Từ khóa: {writing.keyword}</Text>
          ) : undefined}
          {writing?.words.length ? (
            <>
              <Text style={caption}>
                Từ gợi ý{isReviewMode ? '' : ' (chạm để thêm)'}
              </Text>
              <View style={[layout.row, { flexWrap: 'wrap', gap: 8 }]}>
                {writing.words.map((word, position, words) => (
                  <TouchableOpacity
                    accessibilityRole="button"
                    disabled={isReviewMode}
                    key={JSON.stringify(words.slice(0, position + 1))}
                    onPress={() => {
                      onSelectOption(
                        id,
                        [selectedOptionId?.trim(), word]
                          .filter(Boolean)
                          .join(' '),
                      );
                    }}
                    style={[
                      backgrounds.blueTint,
                      layout.justifyCenter,
                      layout.itemsCenter,
                      {
                        borderColor: colors.blueBorder,
                        borderRadius: 10,
                        borderWidth: 1,
                        minHeight: 44,
                        minWidth: 44,
                        paddingHorizontal: 12,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        fonts.primaryAction,
                        fonts.weight_600,
                        { fontSize: 18 },
                      ]}
                    >
                      {word}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : undefined}
          <Text style={heading}>Câu trả lời của bạn</Text>
          {isReviewMode ? (
            <>
              <Text selectable style={caption}>
                {answered ? selectedOptionId : 'Chưa trả lời'}
              </Text>
              <View
                style={[
                  backgrounds.blueTint,
                  { borderRadius: 10, gap: 6, padding: 12 },
                ]}
              >
                <Text style={[fonts.primaryAction, fonts.weight_700]}>
                  Đáp án mẫu
                </Text>
                <Text selectable style={heading}>
                  {writing?.correctAnswers.length
                    ? writing.correctAnswers.join(' / ')
                    : 'Chưa có đáp án mẫu'}
                </Text>
                <Text style={caption}>
                  {manual
                    ? 'Câu này cần tự đối chiếu, không tính vào điểm chấm tự động.'
                    : 'Phần Viết được đối chiếu với đáp án mẫu, bỏ qua khoảng trắng và dấu câu cuối. Câu khác đáp án mẫu chưa được chấm theo ý nghĩa.'}
                </Text>
              </View>
            </>
          ) : (
            <PracticeInput
              answer={selectedOptionId ?? ''}
              label={`Câu trả lời viết câu ${index}`}
              onChange={(value) => {
                onSelectOption(id, value);
              }}
              placeholder="Nhập chữ Hán hoặc câu trả lời…"
            />
          )}
        </>
      ) : (
        <PracticeChoices
          onSelectOption={onSelectOption}
          question={question}
          review={isReviewMode}
          selectedOptionId={selectedOptionId}
          ungraded={manual}
        />
      )}
    </PracticePanel>
  );
});
