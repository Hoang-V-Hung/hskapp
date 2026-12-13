import type {
  ListeningPracticeOption,
  ListeningPracticeQuestion,
} from '../../types';

import { memo } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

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
import { ReadingPracticeImage } from '../Reading/ReadingPracticeImage';

type AnswerProps = {
  readonly onSelectOption: (questionId: string, value: string) => void;
  readonly question: ListeningPracticeQuestion;
  readonly selectedOptionId: string | undefined;
};
type Props = AnswerProps & {
  readonly bookmarked: boolean | undefined;
  readonly onToggleBookmark: (questionId: string) => void;
  readonly showAudio: boolean;
};

export function ListeningGroupImages({
  images,
}: {
  readonly images: ListeningPracticeOption[];
}) {
  const { backgrounds, fonts, layout } = useTheme();
  return (
    <PracticePanel>
      <View style={[layout.row, { flexWrap: 'wrap', gap: 8 }]}>
        {images.map((image) => (
          <View
            key={image.label}
            style={[
              backgrounds.primaryLight,
              layout.itemsCenter,
              { borderRadius: 8, gap: 4, padding: 4, width: '31%' },
            ]}
          >
            <Text style={[fonts.primaryAction, fonts.weight_700]}>
              {image.label}
            </Text>
            {image.imageUrl ? (
              <ReadingPracticeImage
                accessibilityLabel={`Phóng to ảnh ${image.label}`}
                showHint={false}
                uri={image.imageUrl}
              />
            ) : undefined}
          </View>
        ))}
      </View>
    </PracticePanel>
  );
}

function AnswerField({
  onSelectOption,
  question,
  selectedOptionId,
}: AnswerProps) {
  const { colors, fonts, layout } = useTheme();

  const selected = Boolean(selectedOptionId);
  if (question.type === 'LISTEN_REPEAT') {
    return (
      <>
        <Text style={[fonts.inkMuted, { fontSize: 15, lineHeight: 22 }]}>
          {question.imageUrl
            ? 'Nghe audio, đọc lại theo hình rồi đánh dấu khi đã luyện xong.'
            : 'Nghe audio, đọc lại rồi đánh dấu khi đã luyện xong.'}
        </Text>
        <TouchableOpacity
          accessibilityLabel={`Đã luyện xong mục ${question.index}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selected }}
          onPress={() => {
            onSelectOption(question.id, selected ? '' : 'completed');
          }}
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyCenter,
            {
              backgroundColor: selected ? colors.blueTint : colors.white,
              borderColor: colors.primary,
              borderRadius: 10,
              borderWidth: 1,
              gap: 8,
              marginTop: 3,
              minHeight: 44,
              padding: 8,
            },
          ]}
        >
          <StudyIcon color={colors.primary} name="check" size={22} />
          <Text
            style={[
              fonts.primaryAction,
              fonts.weight_700,
              fonts.alignCenter,
              { flexShrink: 1, fontSize: 15 },
            ]}
          >
            {selected ? 'Đã luyện xong' : 'Đánh dấu đã luyện xong'}
          </Text>
        </TouchableOpacity>
      </>
    );
  }
  if (question.type === 'DICTATION') {
    return (
      <View style={{ gap: 6, marginBottom: 4, marginTop: 3 }}>
        <Text style={[fonts.inkNavy, fonts.weight_700, fonts.size_16]}>
          Câu trả lời của bạn
        </Text>
        {question.inputHint ? (
          <Text style={[fonts.inkMuted, { fontSize: 14, lineHeight: 21 }]}>
            {question.inputHint}
          </Text>
        ) : undefined}
        <PracticeInput
          answer={selectedOptionId ?? ''}
          label={`Câu trả lời bài nghe ${question.index}`}
          onChange={(value) => {
            onSelectOption(question.id, value);
          }}
          placeholder={
            question.imageUrl
              ? 'Ghi câu trả lời theo thứ tự các mục trong hình…'
              : 'Nhập câu trả lời của bạn…'
          }
        />
      </View>
    );
  }
  return (
    <PracticeChoices
      onSelectOption={onSelectOption}
      question={question}
      selectedOptionId={selectedOptionId}
    />
  );
}

export const ListeningQuestionCard = memo(function ListeningQuestionCard({
  bookmarked,
  onSelectOption,
  onToggleBookmark,
  question,
  selectedOptionId,
  showAudio,
}: Props) {
  const { fonts, layout } = useTheme();
  const sentence =
    question.type === 'TRUE_FALSE' ? question.sentence : undefined;
  return (
    <PracticePanel>
      <PracticeQuestionRow
        action={
          <PracticeBookmarkButton
            index={question.index}
            onPress={() => {
              onToggleBookmark(question.id);
            }}
            selected={bookmarked}
          />
        }
        index={question.index}
      >
        {showAudio && question.audioUrl ? (
          <QuestionAudioPlayer
            label={`câu ${question.index}`}
            prominent
            url={question.audioUrl}
          />
        ) : (
          <View style={layout.flex_1} />
        )}
      </PracticeQuestionRow>
      {question.instruction && question.instruction !== sentence ? (
        <Text
          style={[
            fonts.inkNavy,
            fonts.weight_700,
            fonts.size_16,
            { lineHeight: 23 },
          ]}
        >
          {question.instruction}
        </Text>
      ) : undefined}
      {question.imageUrl ? (
        <ReadingPracticeImage
          hint={<PracticeImageHint />}
          key={question.imageUrl}
          style={{ marginBottom: 2, marginTop: 4 }}
          uri={question.imageUrl}
        />
      ) : undefined}
      {sentence ? (
        <Text style={[fonts.inkNavy, { fontSize: 17, lineHeight: 24 }]}>
          {question.starred ? '★ ' : ''}
          {sentence}
        </Text>
      ) : undefined}
      <AnswerField
        onSelectOption={onSelectOption}
        question={question}
        selectedOptionId={selectedOptionId}
      />
    </PracticePanel>
  );
});
