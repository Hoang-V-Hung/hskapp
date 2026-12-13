// @refresh reset
import type { SharedAudioRow } from '../../components/sharedAudioRows';
import type {
  ListeningPracticeOption,
  ListeningPracticeQuestion,
} from '../../types';
import type { ListeningSubmission } from './ListeningPracticeResultView';
import type { ListRenderItem, ViewToken } from 'react-native';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useScreenBackHandler } from '@/navigation/useScreenBackHandler';
import { useTheme } from '@/theme';

import { educationApi } from '@/services/education/api';
import { transformQuestionToListening } from '@/services/education/transformers';
import { AppAlert } from '@/services/feedback/appAlert';
import {
  clearLearningDraft,
  readLearningDraft,
  useLearningDraft,
} from '@/services/offline/drafts';
import { OfflineUnavailableError } from '@/services/offline/transport';

import { QuestionGridModal, SubmitConfirmModal } from '../../components';
import { PracticeHeader } from '../../components/PracticeHeader';
import {
  practiceContent,
  PracticeFooter,
  PracticeHint,
  PracticeProgress,
} from '../../components/PracticeUI';
import {
  SharedAudioEnd,
  SharedAudioHeader,
} from '../../components/SharedAudioHeader';
import {
  audioStickyHeaderIndices,
  buildSharedAudioRows,
} from '../../components/sharedAudioRows';
import { useAudioListScroll } from '../../components/useAudioListScroll';
import {
  ListeningGroupImages,
  ListeningQuestionCard,
} from './ListeningQuestionCard';

type FlatItem =
  | { id: string; images: ListeningPracticeOption[]; kind: 'group_header' }
  | SharedAudioRow<ListeningPracticeQuestion>;

type Props = {
  readonly hskLevel: number;
  readonly onBack: () => void;
  readonly onSubmit?: (result: ListeningSubmission) => void;
  readonly practiceSetId: number;
};

const percent = 100;
const viewabilityConfig = { itemVisiblePercentThreshold: 50 };

export function ListeningPracticeView({
  hskLevel,
  onBack,
  onSubmit = undefined,
  practiceSetId,
}: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const [questions, setQuestions] = useState<ListeningPracticeQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sourceVersion, setSourceVersion] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});
  const draftKey = `listening:${practiceSetId}`;

  useEffect(() => {
    let cancelled = false;
    const fetchQuestions = async () => {
      try {
        setIsLoading(true);
        const set = await educationApi.openPracticeSet(practiceSetId);
        if (
          set.id !== practiceSetId ||
          set.skill !== 'LISTENING' ||
          set.hskLevel !== hskLevel
        ) {
          throw new Error(
            'The selected set is not a listening set for this HSK level.',
          );
        }
        // Hermes on older Android builds does not provide toSorted.
        // eslint-disable-next-line unicorn/no-array-sort
        const links = [...(set.practiceSetQuestions ?? [])].sort(
          (left, right) => left.order - right.order,
        );
        if (
          links.some(
            (link) =>
              link.question.skill !== 'LISTENING' ||
              link.question.hskLevel !== hskLevel,
          )
        ) {
          throw new Error(
            'The selected listening set contains missing or mismatched questions.',
          );
        }
        const mappedQuestions = links.map(({ question }, index) =>
          transformQuestionToListening(question, index + 1, set.audioUrl),
        );
        if (!cancelled) {
          const version = JSON.stringify([
            set.updatedAt,
            mappedQuestions.map((question) => question.id),
          ]);
          const draft = readLearningDraft(draftKey, version);
          setSourceVersion(version);
          setQuestions(mappedQuestions);
          setAnswers(draft.answers ?? {});
          setBookmarks(draft.bookmarks ?? {});
        }
      } catch (error) {
        if (!cancelled) {
          setQuestions([]);
          AppAlert.error(
            'Không thể tải bài luyện',
            error instanceof OfflineUnavailableError
              ? error.message
              : 'Vui lòng kiểm tra kết nối và mở lại bài luyện.',
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void fetchQuestions();
    return () => {
      cancelled = true;
    };
  }, [draftKey, hskLevel, practiceSetId]);

  const studyTimer = useStudyTimer(
    !isLoading && questions.length > 0,
    'practice_listening',
  );
  const flatData = useMemo(() => buildFlatData(questions), [questions]);
  const stickyHeaders = useMemo(
    () => audioStickyHeaderIndices(flatData, 1),
    [flatData],
  );
  const {
    listRef: flatListReference,
    onScrollToIndexFailed,
    rememberHeaderHeight,
    scrollToQuestion,
  } = useAudioListScroll(flatData);

  useLearningDraft(draftKey, !isLoading && questions.length > 0, {
    answers,
    bookmarks,
    sourceVersion,
  });
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showGridModal, setShowGridModal] = useState(false);
  const [currentQuestionId, setCurrentQuestionId] = useState<string>();

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<FlatItem>[] }) => {
      if (viewableItems.length > 0) {
        const firstQ = viewableItems.find((v) => v.item.kind === 'question');
        if (firstQ?.item.kind === 'question') {
          setCurrentQuestionId(firstQ.item.question.id);
        }
      }
    },
    [],
  );

  const { markActivity: handleActivity } = studyTimer;
  const handleSelectOption = useCallback(
    (questionId: string, optionId: string) => {
      setAnswers((previous) => {
        if (optionId.trim()) return { ...previous, [questionId]: optionId };
        const { [questionId]: removed, ...remaining } = previous;
        return removed ? remaining : previous;
      });
    },
    [],
  );

  const handleToggleBookmark = useCallback((questionId: string) => {
    setBookmarks((previous) => ({
      ...previous,
      [questionId]: !previous[questionId],
    }));
  }, []);

  const handleConfirmSubmit = () => {
    setShowSubmitModal(false);
    let correct = 0;
    const gradableQuestions = questions.filter(
      (question) => !question.requiresManualReview,
    );
    for (const q of gradableQuestions) {
      if (answers[q.id] === q.correctOptionId) correct++;
    }
    if (onSubmit) {
      onSubmit({
        answers,
        completedCount: Object.keys(answers).length,
        correctCount: correct,
        durationInSeconds: studyTimer.takeSeconds(),
        gradedCount: gradableQuestions.length,
        manualCount: questions.length - gradableQuestions.length,
        questions,
        score:
          gradableQuestions.length > 0
            ? Math.round((correct / gradableQuestions.length) * percent)
            : // eslint-disable-next-line unicorn/no-null -- The score API uses null for manual review.
              null,
        totalCount: questions.length,
      });
      clearLearningDraft(draftKey);
    } else {
      onBack();
    }
  };

  const handleGridPress = useCallback(
    (questionId: string) => {
      setShowGridModal(false);
      const index = flatData.findIndex(
        (item) => item.kind === 'question' && item.question.id === questionId,
      );
      if (index === -1) return;
      const row = flatData[index];
      scrollToQuestion(
        index,
        row.kind === 'question' ? row.sharedAudioHeaderId : undefined,
      );
    },
    [flatData, scrollToQuestion],
  );

  const handleExitPress = useCallback(() => {
    AppAlert.confirm(
      'Thoát bài luyện tập',
      'Bạn có chắc chắn muốn thoát? Kết quả hiện tại sẽ không được lưu.',
      [
        { style: 'cancel', text: 'Hủy' },
        { onPress: onBack, style: 'destructive', text: 'Thoát' },
      ],
    );
  }, [onBack]);

  useScreenBackHandler(() => {
    if (isLoading || questions.length === 0) onBack();
    else handleExitPress();
    return true;
  });

  const answeredCount = Object.keys(answers).length;
  const totalCount = questions.length;
  const remainingCount = totalCount - answeredCount;
  const manualCount = questions.filter(
    (question) => question.requiresManualReview,
  ).length;
  const isManualOnly = totalCount > 0 && manualCount === totalCount;
  const submitLabel = 'Hoàn thành';

  const gridItems = useMemo(
    () =>
      questions.map((q) => ({
        id: q.id,
        index: q.index,
        isAnswered: !!answers[q.id],
        isBookmarked: bookmarks[q.id],
        isCurrent: q.id === currentQuestionId,
      })),
    [questions, answers, bookmarks, currentQuestionId],
  );

  const renderItem = useCallback<ListRenderItem<FlatItem>>(
    ({ item }) => {
      if (item.kind === 'audio_header')
        return (
          <SharedAudioHeader
            label={item.label}
            onHeight={(height) => {
              rememberHeaderHeight(item.id, height);
            }}
            prominent
            url={item.audioUrl}
          />
        );
      if (item.kind === 'audio_end') return <SharedAudioEnd />;
      if (item.kind === 'group_header')
        return <ListeningGroupImages images={item.images} />;
      const q = item.question;
      return (
        <ListeningQuestionCard
          bookmarked={bookmarks[q.id]}
          onSelectOption={handleSelectOption}
          onToggleBookmark={handleToggleBookmark}
          question={q}
          selectedOptionId={answers[q.id]}
          showAudio={!item.sharedAudioHeaderId}
        />
      );
    },
    [
      answers,
      bookmarks,
      handleSelectOption,
      handleToggleBookmark,
      rememberHeaderHeight,
    ],
  );

  if (isLoading || totalCount === 0) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[
          layout.flex_1,
          backgrounds.primaryLight,
          layout.justifyCenter,
          layout.itemsCenter,
          { gap: 14 },
        ]}
      >
        {isLoading ? (
          <ActivityIndicator
            accessibilityLabel="Đang tải bài luyện nghe"
            color={colors.primary}
            size="large"
          />
        ) : (
          <>
            <Text style={[fonts.inkMuted, fonts.size_16]}>
              Không có câu hỏi nào.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={onBack}
              style={[
                backgrounds.primaryAction,
                { borderRadius: 9, padding: 12 },
              ]}
            >
              <Text style={[fonts.white, fonts.weight_700]}>Quay lại</Text>
            </TouchableOpacity>
          </>
        )}
      </SafeAreaView>
    );
  }

  const openSubmit = () => {
    setShowSubmitModal(true);
  };
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      onTouchMove={handleActivity}
      onTouchStart={handleActivity}
      style={[layout.flex_1, backgrounds.white]}
    >
      <PracticeHeader
        onBack={handleExitPress}
        onOpenGrid={() => {
          setShowGridModal(true);
        }}
        onSubmit={openSubmit}
        progressBar={
          <PracticeProgress completed={answeredCount} total={totalCount} />
        }
        submitLabel={submitLabel}
        subtitle={`${answeredCount}/${totalCount} mục đã làm`}
        title="Luyện tập kỹ năng nghe"
      />
      <FlatList
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={practiceContent}
        data={flatData}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(item) => item.id}
        ListFooterComponent={
          <PracticeFooter
            completed={answeredCount}
            onSubmit={openSubmit}
            submitLabel={submitLabel}
            total={totalCount}
          />
        }
        ListHeaderComponent={
          <PracticeHint>
            Nghe audio và làm theo yêu cầu của từng mục.
          </PracticeHint>
        }
        onScrollToIndexFailed={onScrollToIndexFailed}
        onViewableItemsChanged={onViewableItemsChanged}
        ref={flatListReference}
        removeClippedSubviews={false}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={stickyHeaders}
        style={backgrounds.primaryLight}
        viewabilityConfig={viewabilityConfig}
      />
      <SubmitConfirmModal
        confirmButtonText={submitLabel}
        onClose={() => {
          setShowSubmitModal(false);
        }}
        onConfirm={handleConfirmSubmit}
        remainingCount={remainingCount}
        remainingWarningText={
          manualCount
            ? `Bạn còn ${remainingCount} mục chưa làm. Các mục tự luyện không được chấm điểm tự động.`
            : undefined
        }
        title={
          isManualOnly
            ? 'Hoàn thành bài tự luyện?'
            : 'Hoàn thành bài luyện nghe?'
        }
        visible={showSubmitModal}
      />

      {/* Grid Modal */}
      <QuestionGridModal
        items={gridItems}
        onClose={() => {
          setShowGridModal(false);
        }}
        onSelectItem={(item) => {
          handleGridPress(String(item.id));
        }}
        visible={showGridModal}
      />
    </SafeAreaView>
  );
}

function buildFlatData(questions: ListeningPracticeQuestion[]): FlatItem[] {
  const items: FlatItem[] = [];
  const group = questions.find(
    (question) =>
      question.type === 'GROUP_SELECT' && question.groupImages?.length,
  )?.groupImages;
  let groupHeaderInserted = false;
  for (const row of buildSharedAudioRows(questions)) {
    if (
      row.kind === 'question' &&
      row.question.type === 'GROUP_SELECT' &&
      group &&
      !groupHeaderInserted
    ) {
      items.push({ id: 'group_header', images: group, kind: 'group_header' });
      groupHeaderInserted = true;
    }
    items.push(row);
  }
  return items;
}
