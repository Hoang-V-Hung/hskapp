// @refresh reset
import type { ReadingSubmission } from './ReadingPracticeResultView';

import { usePracticeSet } from '../usePracticeSet';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import {
  SectionList,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useTheme, vs } from '@/theme';

import {
  QuestionGridModal,
  SubmitConfirmModal,
} from '@/screens/Education/components';

import { clearLearningDraft } from '@/services/offline/drafts';

import { PinyinHint } from '../../components/PinyinHint';
import {
  PracticeChoices,
  PracticeInput,
} from '../../components/PracticeAnswers';
import { PracticeBookmarkButton } from '../../components/PracticeBookmarkButton';
import { usePracticeDialogs, usePracticeExit } from '../../components/practiceControls';
import { PracticeHeader } from '../../components/PracticeHeader';
import { PracticeScreen, PracticeStatus } from '../../components/PracticeScreen';
import {
  practiceContent,
  PracticeFooter,
  PracticeHint,
  PracticeImageHint,
  PracticePanel,
  PracticeQuestionRow,
} from '../../components/PracticeUI';
import { ReadingPracticeQuestion } from '../../types';
import { ReadingPracticeImage } from './ReadingPracticeImage';

interface Props {
  hskLevel: number;
  practiceSetId: number;
  onBack: () => void;
  onSubmit?: (result: ReadingSubmission) => void;
}

interface ReadingInstructionGroup {
  startIndex: number;
  endIndex: number;
  label: string;
  instruction: string;
  contextImageUrl?: string;
  example?: ReadingPracticeQuestion['example'];
}

const buildReadingInstructionGroups = (questions: ReadingPracticeQuestion[]) => {
  const groups: (ReadingInstructionGroup | undefined)[] = new Array(questions.length);
  const normalize = (instruction?: string) => instruction?.trim().replace(/\s+/g, ' ') || '';

  for (let startIndex = 0; startIndex < questions.length;) {
    const instruction = normalize(questions[startIndex].instruction);
    if (!instruction) {
      startIndex++;
      continue;
    }
    let endIndex = startIndex;
    while (endIndex + 1 < questions.length && normalize(questions[endIndex + 1].instruction) === instruction) {
      endIndex++;
    }
    const first = questions[startIndex];
    const last = questions[endIndex];
    const sharedImage = first.contextImageUrl;
    const sharedExample = first.example;
    const group: ReadingInstructionGroup = {
      startIndex,
      endIndex,
      label: startIndex === endIndex ? `Câu ${first.index}` : `Câu ${first.index}–${last.index}`,
      instruction,
      contextImageUrl: sharedImage && questions.slice(startIndex, endIndex + 1).every(question => question.contextImageUrl === sharedImage)
        ? sharedImage : undefined,
      example: sharedExample && questions.slice(startIndex, endIndex + 1).every(question =>
        question.example?.sentence === sharedExample.sentence
        && question.example?.pinyin === sharedExample.pinyin
        && question.example?.answer === sharedExample.answer)
        ? sharedExample : undefined,
    };
    groups.fill(group, startIndex, endIndex + 1);
    startIndex = endIndex + 1;
  }
  return groups;
};

interface ReadingQuestionSection {
  key: string;
  startIndex: number;
  instructionGroup?: ReadingInstructionGroup;
  data: ReadingPracticeQuestion[];
}

const buildReadingSections = (questions: ReadingPracticeQuestion[]): ReadingQuestionSection[] => {
  const groups = buildReadingInstructionGroups(questions);
  const sections: ReadingQuestionSection[] = [];
  for (let index = 0; index < questions.length;) {
    const group = groups[index];
    const endIndex = group?.endIndex ?? index;
    sections.push({ key: questions[index].id, startIndex: index, instructionGroup: group, data: questions.slice(index, endIndex + 1) });
    index = endIndex + 1;
  }
  return sections;
};

function ReadingInstructionHeader({
  group,
  maxImageHeight,
}: {
  group: ReadingInstructionGroup;
  maxImageHeight: number;
}) {
  const { backgrounds, fonts } = useTheme();
  return (
    <View style={backgrounds.primaryLight}>
      <PracticePanel>
        <Text
          accessibilityRole="header"
          style={[fonts.primaryAction, fonts.weight_700, fonts.size_16]}
        >
          {group.label}
        </Text>
        <Text
          style={[
            fonts.inkNavy,
            fonts.weight_600,
            { fontSize: 15, lineHeight: 21 },
          ]}
        >
          {group.instruction}
        </Text>
        {group.contextImageUrl ? (
          <ReadingPracticeImage
            key={group.contextImageUrl}
            uri={group.contextImageUrl}
            hint={<PracticeImageHint />}
            style={{ marginVertical: 0 }}
            maxHeight={maxImageHeight}
          />
        ) : undefined}
      </PracticePanel>
    </View>
  );
}

function ReadingExample({
  example,
}: {
  example: NonNullable<ReadingPracticeQuestion['example']>;
}) {
  const { backgrounds, fonts, layout } = useTheme();
  return (
    <View
      style={[backgrounds.blueTint, { borderRadius: 10, padding: 12, gap: 6 }]}
    >
      <View style={[layout.row, layout.justifyBetween]}>
        <Text style={[fonts.primaryAction, fonts.weight_700]}>Ví dụ</Text>
        <Text style={[fonts.primaryAction, fonts.weight_700]}>
          Chọn {example.answer}
        </Text>
      </View>
      <Text style={[fonts.inkNavy, fonts.size_16]}>{example.sentence}</Text>
      {example.pinyin ? (
        <PinyinHint key={example.sentence}>
          <Text
            accessibilityLabel={`Pinyin: ${example.pinyin}`}
            style={fonts.inkMuted}
          >
            {example.pinyin}
          </Text>
        </PinyinHint>
      ) : undefined}
    </View>
  );
}

const ReadingQuestionCard = React.memo(function ReadingQuestionCard({
  question,
  instructionGroup,
  isGroupStart,
  selectedOptionId,
  onSelectOption,
  bookmarked,
  onToggleBookmark,
}: {
  readonly question: ReadingPracticeQuestion;
  readonly instructionGroup?: ReadingInstructionGroup;
  readonly isGroupStart: boolean;
  readonly selectedOptionId?: string;
  readonly onSelectOption: (id: string, value: string) => void;
  readonly bookmarked?: boolean;
  readonly onToggleBookmark: (id: string) => void;
}) {
  const { backgrounds, fonts, layout } = useTheme();
  const example = instructionGroup?.example
    ? isGroupStart
      ? instructionGroup.example
      : undefined
    : question.example;
  const group = question.groupImages ?? question.groupVocabs;
  const sentence = question.character || question.sentence;
  return (
    <PracticePanel>
      <PracticeQuestionRow
        index={question.index}
        action={
          <PracticeBookmarkButton
            index={question.index}
            selected={bookmarked}
            onPress={() => {
              onToggleBookmark(question.id);
            }}
          />
        }
      >
        <View style={layout.flex_1} />
      </PracticeQuestionRow>
      {!instructionGroup && question.instruction ? (
        <Text style={[fonts.inkNavy, fonts.weight_700, fonts.size_16]}>
          {question.instruction}
        </Text>
      ) : undefined}
      {!instructionGroup?.contextImageUrl && question.contextImageUrl ? (
        <ReadingPracticeImage
          key={question.contextImageUrl}
          uri={question.contextImageUrl}
          hint={<PracticeImageHint />}
          style={{ marginVertical: 0 }}
        />
      ) : undefined}
      {example ? <ReadingExample example={example} /> : undefined}
      {group?.length ? (
        <>
          <Text style={[fonts.inkNavy, fonts.weight_700, fonts.size_16]}>
            Các phương án
          </Text>
          <View style={[layout.row, { flexWrap: 'wrap', gap: 8 }]}>
            {group.map((option) => (
              <View
                key={option.id}
                style={[
                  layout.itemsCenter,
                  backgrounds.primaryLight,
                  { width: '31%', gap: 4, borderRadius: 8, padding: 5 },
                ]}
              >
                <Text style={[fonts.weight_700, fonts.primaryAction]}>
                  {option.label}
                </Text>
                {option.imageUrl ? (
                  <ReadingPracticeImage
                    uri={option.imageUrl}
                    showHint={false}
                    accessibilityLabel={`Phóng to ảnh ${option.label}`}
                  />
                ) : undefined}
                {option.text ? (
                  <Text style={[fonts.inkNavy, fonts.size_16]}>
                    {option.text}
                  </Text>
                ) : undefined}
              </View>
            ))}
          </View>
        </>
      ) : undefined}
      {sentence && sentence !== instructionGroup?.instruction ? (
        <Text
          style={[
            fonts.inkNavy,
            fonts.weight_700,
            { fontSize: 18, lineHeight: 26 },
          ]}
        >
          {sentence}
        </Text>
      ) : undefined}
      {question.pinyin ? (
        <PinyinHint key={question.id}>
          <Text
            accessibilityLabel={`Pinyin: ${question.pinyin}`}
            style={[fonts.inkMuted, { fontSize: 15 }]}
          >
            {question.pinyin}
          </Text>
        </PinyinHint>
      ) : undefined}
      {question.imageUrl ? (
        <ReadingPracticeImage
          key={question.imageUrl}
          uri={question.imageUrl}
          aspectRatio={question.imageAspectRatio}
          hint={<PracticeImageHint />}
          style={{ marginVertical: 0 }}
        />
      ) : undefined}
      {question.type === 'GUIDED_PRACTICE' ? (
        <>
          <Text style={[fonts.inkNavy, fonts.weight_700, fonts.size_16]}>
            Câu trả lời của bạn
          </Text>
          <Text style={[fonts.inkMuted, { fontSize: 15, lineHeight: 22 }]}>
            Ghi câu trả lời theo từng mục trong hình. Phần tự luyện này không
            chấm tự động.
          </Text>
          <PracticeInput
            label="Câu trả lời cho các mục trong hình"
            answer={selectedOptionId ?? ''}
            onChange={(value) => {
              onSelectOption(question.id, value);
            }}
            placeholder="Ghi câu trả lời theo thứ tự các mục trong hình…"
          />
        </>
      ) : (
        <PracticeChoices
          question={question}
          selectedOptionId={selectedOptionId}
          onSelectOption={onSelectOption}
        />
      )}
    </PracticePanel>
  );
});
import { transformQuestionToReading } from '@/services/education/transformers';

const ReadingPracticeSession = ({ hskLevel, practiceSetId, onBack, onSubmit }: Props) => {
  const { colors } = useTheme();
  const {
    answers, bookmarks, currentIndex, draftKey, handleSelectOption, handleToggleBookmark,
    isLoading, questions, setCurrentIndex,
  } = usePracticeSet('READING', hskLevel, practiceSetId, transformQuestionToReading);

  const sections = useMemo(() => buildReadingSections(questions), [questions]);
  const { height: windowHeight } = useWindowDimensions();
  const maxPinnedImageHeight = Math.min(vs(220), windowHeight * 0.28);

  const studyTimer = useStudyTimer(!isLoading && questions.length > 0, 'practice_reading');
  const { closeDialog, gridDialog, openGrid, openSubmit, submitDialog } =
    usePracticeDialogs();
  const sectionListRef = useRef<SectionList<ReadingPracticeQuestion, ReadingQuestionSection>>(null);
  const pendingScroll = useRef<{ sectionIndex: number; itemIndex: number } | null>(null);
  const scrollRetryCount = useRef(0);
  const scrollRetryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    pendingScroll.current = null;
    scrollRetryCount.current = 0;
    return () => { if (scrollRetryTimer.current) clearTimeout(scrollRetryTimer.current); };
  }, [practiceSetId]);

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    const firstQuestion = viewableItems.find((item: any) => typeof item.index === 'number' && item.section);
    if (firstQuestion) {
      setCurrentIndex(firstQuestion.section.startIndex + firstQuestion.index);
    }
  }).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;

  const handleConfirmSubmit = () => {
    closeDialog();
    let correct = 0;
    const gradableQuestions = questions.filter(q => !q.requiresManualReview);
    gradableQuestions.forEach(q => {
      if (answers[q.id] === q.correctOptionId) correct++;
    });
    if (onSubmit) {
      onSubmit({ score: gradableQuestions.length ? Math.round((correct / gradableQuestions.length) * 100) : 0, correctCount: correct, totalCount: questions.length, answers, questions, durationInSeconds: studyTimer.takeSeconds() });
      clearLearningDraft(draftKey);
    } else {
      onBack();
    }
  };

  const handleGridPress = useCallback((index: number) => {
    const sectionIndex = sections.findIndex(section => index >= section.startIndex && index < section.startIndex + section.data.length);
    if (sectionIndex < 0) return;
    if (scrollRetryTimer.current) clearTimeout(scrollRetryTimer.current);
    // The native section list counts its header before the first question.
    const location = { sectionIndex, itemIndex: index - sections[sectionIndex].startIndex + 1 };
    pendingScroll.current = location;
    scrollRetryCount.current = 0;
    sectionListRef.current?.scrollToLocation({ ...location, animated: true, viewPosition: 0 });
  }, [sections]);

  const handleExit = usePracticeExit(onBack, !isLoading && questions.length > 0);

  const answeredCount = questions.filter((question) =>
    answers[question.id]?.trim(),
  ).length;
  const totalCount = questions.length;
  const remainingCount = totalCount - answeredCount;
  const hasGuidedPractice = questions.some(
    (question) => question.type === 'GUIDED_PRACTICE',
  );
  const isManualOnly =
    questions.length > 0 &&
    questions.every((question) => question.requiresManualReview);
  const countUnit = hasGuidedPractice ? 'mục' : 'câu';
  const submitLabel = 'Hoàn thành';

  const gridItems = useMemo(() => {
    if (!gridDialog.visible) return [];
    return questions.map((q, idx) => ({
      id: q.id,
      index: q.index,
      isAnswered: !!answers[q.id],
      isBookmarked: !!bookmarks[q.id],
      isCurrent: idx === currentIndex,
    }));
  }, [gridDialog.visible, questions, answers, bookmarks, currentIndex]);

  if (isLoading || questions.length === 0) {
    return <PracticeStatus loading={isLoading} onBack={onBack} />;
  }

  return (
    <PracticeScreen markActivity={studyTimer.markActivity}>
      <PracticeHeader
        completed={answeredCount}
        total={totalCount}
        title="Luyện tập kỹ năng đọc"
        subtitle={`${answeredCount}/${totalCount} ${countUnit} đã làm`}
        onBack={handleExit}
        onOpenGrid={openGrid}
        onSubmit={openSubmit}
        submitLabel={submitLabel}
      />

      <SectionList<ReadingPracticeQuestion, ReadingQuestionSection>
        ref={sectionListRef}
        sections={sections}
        stickySectionHeadersEnabled
        removeClippedSubviews={false}
        keyExtractor={(item) => item.id}
        renderSectionHeader={({ section }) =>
          section.instructionGroup ? (
            <ReadingInstructionHeader
              group={section.instructionGroup}
              maxImageHeight={maxPinnedImageHeight}
            />
          ) : null
        }
        renderItem={({ item, index, section }) => (
          <ReadingQuestionCard
            question={item}
            instructionGroup={section.instructionGroup}
            isGroupStart={index === 0}
            selectedOptionId={answers[item.id]}
            onSelectOption={handleSelectOption}
            bookmarked={bookmarks[item.id]}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: colors.primaryLight }}
        contentContainerStyle={practiceContent}
        ListHeaderComponent={
          <PracticeHint>Đọc yêu cầu rồi chọn hoặc nhập đáp án.</PracticeHint>
        }
        showsVerticalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onScrollToIndexFailed={(info) => {
          if (!pendingScroll.current || scrollRetryCount.current >= 3) return;
          scrollRetryCount.current++;
          sectionListRef.current
            ?.getScrollResponder()
            ?.scrollTo({
              y: Math.max(0, info.averageItemLength * info.index),
              animated: false,
            });
          if (scrollRetryTimer.current) clearTimeout(scrollRetryTimer.current);
          scrollRetryTimer.current = setTimeout(() => {
            if (pendingScroll.current)
              sectionListRef.current?.scrollToLocation({
                ...pendingScroll.current,
                animated: true,
                viewPosition: 0,
              });
          }, 250);
        }}
        ListFooterComponent={
          <PracticeFooter
            completed={answeredCount}
            total={totalCount}
            unit={countUnit}
            onSubmit={openSubmit}
            submitLabel={submitLabel}
          />
        }
      />

      {/* Submit Confirm Modal */}
      <SubmitConfirmModal
        {...submitDialog}
        onConfirm={handleConfirmSubmit}
        title={
          isManualOnly
            ? 'Hoàn thành bài tự luyện?'
            : 'Hoàn thành bài luyện đọc?'
        }
        confirmButtonText={submitLabel}
        remainingCount={remainingCount}
        remainingWarningText={
          hasGuidedPractice
            ? `Còn ${remainingCount} bài luyện chưa ghi câu trả lời.`
            : undefined
        }
      />

      {/* Grid Modal */}
      <QuestionGridModal
        {...gridDialog}
        items={gridItems}
        title={hasGuidedPractice ? 'Danh sách bài luyện' : undefined}
        onSelectItem={(_item, idx) => handleGridPress(idx)}
      />
    </PracticeScreen>
  );
};

export const ReadingPracticeView = (props: Props) => (
  <ReadingPracticeSession
    key={`${props.hskLevel}:${props.practiceSetId}`}
    {...props}
  />
);
