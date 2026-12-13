// @refresh reset
import { PinyinHint } from '../../components/PinyinHint';
import {
  readLearningDraft,
  clearLearningDraft,
  useLearningDraft,
} from '@/services/offline/drafts';
import { PracticeBookmarkButton } from '../../components/PracticeBookmarkButton';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  practiceContent,
  PracticeHint,
  PracticeProgress,
  PracticeFooter,
  PracticePanel,
  PracticeQuestionRow,
  PracticeImageHint,
} from '../../components/PracticeUI';
import { PracticeHeader } from '../../components/PracticeHeader';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import React, {
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SectionList,
  useWindowDimensions,
} from 'react-native';
import { AppAlert } from '@/services/feedback/appAlert';
import { useScreenBackHandler } from '@/navigation/useScreenBackHandler';
import {
  PracticeChoices,
  PracticeInput,
} from '../../components/PracticeAnswers';
import { ReadingPracticeQuestion } from '../../types';
import { ms, vs, useTheme } from '@/theme';
import {
  SubmitConfirmModal,
  QuestionGridModal,
} from '@/screens/Education/components';
import { ReadingPracticeImage } from './ReadingPracticeImage';

interface Props {
  hskLevel: number;
  practiceSetId: number;
  onBack: () => void;
  onSubmit?: (result: { score: number, correctCount: number, totalCount: number, answers: Record<string, string>, questions: ReadingPracticeQuestion[], durationInSeconds: number }) => void;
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
import { educationApi } from '@/services/education/api';
import { OfflineUnavailableError } from '@/services/offline/transport';
import { transformQuestionToReading } from '@/services/education/transformers';

const ReadingPracticeSession = ({ hskLevel, practiceSetId, onBack, onSubmit }: Props) => {
  const { colors } = useTheme();
  const [questions, setQuestions] = useState<ReadingPracticeQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sourceVersion, setSourceVersion] = useState('');
  const draftKey = `reading:${practiceSetId}`;
  const sections = useMemo(() => buildReadingSections(questions), [questions]);
  const { height: windowHeight } = useWindowDimensions();
  const maxPinnedImageHeight = Math.min(vs(220), windowHeight * 0.28);

  useEffect(() => {
    let cancelled = false;
    const fetchQuestions = async () => {
      try {
        setIsLoading(true);
        const set = await educationApi.openPracticeSet(practiceSetId);
        if (set.skill !== 'READING' || set.hskLevel !== hskLevel) {
          throw new Error('The selected set is not a reading set for this HSK level.');
        }
        const mappedQuestions = [...(set.practiceSetQuestions ?? [])]
          .sort((left, right) => left.order - right.order)
          .filter(link => link.question)
          .map(({ question }, idx) => transformQuestionToReading(question, idx + 1));
        if (!cancelled) {
          const version = JSON.stringify([set.updatedAt, mappedQuestions.map(question => question.id)]);
          const draft = readLearningDraft(draftKey, version);
          setSourceVersion(version); setQuestions(mappedQuestions); setAnswers(draft.answers || {}); setBookmarks(draft.bookmarks || {}); setCurrentIndex(Math.min(mappedQuestions.length - 1, draft.currentIndex || 0));
        }
      } catch (err) {
        if (!cancelled) { setQuestions([]);
          AppAlert.error('Không thể tải bài luyện', err instanceof OfflineUnavailableError
            ? err.message
            : 'Vui lòng kiểm tra kết nối và mở lại bài luyện.'); }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchQuestions();
    return () => { cancelled = true; };
  }, [hskLevel, practiceSetId]);

  const studyTimer = useStudyTimer(!isLoading && questions.length > 0, 'practice_reading');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showGridModal, setShowGridModal] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  useLearningDraft(draftKey, !isLoading && questions.length > 0, { answers, bookmarks, currentIndex, sourceVersion });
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

  const handleSelectOption = useCallback((questionId: string, optionId: string) => {
    setAnswers(prev => {
      const next = { ...prev };
      if (optionId.trim()) next[questionId] = optionId;
      else delete next[questionId];
      return next;
    });
  }, []);

  const handleToggleBookmark = useCallback((questionId: string) => {
    setBookmarks(prev => ({ ...prev, [questionId]: !prev[questionId] }));
  }, []);

  const handleConfirmSubmit = () => {
    setShowSubmitModal(false);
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
    setShowGridModal(false);
    const sectionIndex = sections.findIndex(section => index >= section.startIndex && index < section.startIndex + section.data.length);
    if (sectionIndex < 0) return;
    if (scrollRetryTimer.current) clearTimeout(scrollRetryTimer.current);
    // The native section list counts its header before the first question.
    const location = { sectionIndex, itemIndex: index - sections[sectionIndex].startIndex + 1 };
    pendingScroll.current = location;
    scrollRetryCount.current = 0;
    sectionListRef.current?.scrollToLocation({ ...location, animated: true, viewPosition: 0 });
  }, [sections]);

  const handleExitPress = useCallback(() => {
    AppAlert.confirm(
      'Thoát bài luyện tập',
      'Bạn có chắc chắn muốn thoát? Kết quả hiện tại sẽ không được lưu.',
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Thoát', style: 'destructive', onPress: onBack },
      ]
    );
  }, [onBack]);

  useScreenBackHandler(() => {
    if (isLoading || questions.length === 0) onBack();
    else handleExitPress();
    return true;
  });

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

  const gridItems = useMemo(
    () =>
      questions.map((q, idx) => ({
        id: q.id,
        index: q.index,
        isAnswered: !!answers[q.id],
        isBookmarked: !!bookmarks[q.id],
        isCurrent: idx === currentIndex,
      })),
    [questions, answers, bookmarks, currentIndex],
  );

  if (isLoading) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right']}
        onTouchStart={studyTimer.markActivity}
        onTouchMove={studyTimer.markActivity}
        style={{
          flex: 1,
          backgroundColor: colors.white,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Text style={{ fontSize: 16, color: colors.inkMuted }}>
          Đang tải dữ liệu...
        </Text>
      </SafeAreaView>
    );
  }

  if (questions.length === 0) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right']}
        onTouchStart={studyTimer.markActivity}
        onTouchMove={studyTimer.markActivity}
        style={{
          flex: 1,
          backgroundColor: colors.white,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Text
          style={{ fontSize: 16, color: colors.inkMuted, marginBottom: vs(16) }}
        >
          Không có câu hỏi nào.
        </Text>
        <TouchableOpacity
          onPress={onBack}
          style={{
            padding: ms(12),
            backgroundColor: colors.primaryAction,
            borderRadius: ms(8),
          }}
        >
          <Text style={{ color: colors.white, fontWeight: 'bold' }}>
            Quay lại
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      onTouchStart={studyTimer.markActivity}
      onTouchMove={studyTimer.markActivity}
      style={{ flex: 1, backgroundColor: colors.white }}
    >
      <PracticeHeader
        progressBar={
          <PracticeProgress completed={answeredCount} total={totalCount} />
        }
        title="Luyện tập kỹ năng đọc"
        subtitle={`${answeredCount}/${totalCount} ${countUnit} đã làm`}
        onBack={handleExitPress}
        onOpenGrid={() => setShowGridModal(true)}
        onSubmit={() => setShowSubmitModal(true)}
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
            onSubmit={() => setShowSubmitModal(true)}
            submitLabel={submitLabel}
          />
        }
      />

      {/* Submit Confirm Modal */}
      <SubmitConfirmModal
        visible={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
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
        visible={showGridModal}
        onClose={() => setShowGridModal(false)}
        items={gridItems}
        title={hasGuidedPractice ? 'Danh sách bài luyện' : undefined}
        onSelectItem={(_item, idx) => handleGridPress(idx)}
      />
    </SafeAreaView>
  );
};

export const ReadingPracticeView = (props: Props) => (
  <ReadingPracticeSession
    key={`${props.hskLevel}:${props.practiceSetId}`}
    {...props}
  />
);
