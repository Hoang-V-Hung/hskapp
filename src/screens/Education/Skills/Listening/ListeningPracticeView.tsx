import { usePracticeSet } from '../usePracticeSet';
// @refresh reset
import type { SharedAudioRow } from '../../components/sharedAudioRows';
import type {
  ListeningPracticeOption,
  ListeningPracticeQuestion,
} from '../../types';
import type { ListeningSubmission } from './ListeningPracticeResultView';
import type { ListRenderItem, ViewToken } from 'react-native';

import { useCallback, useMemo, useState } from 'react';
import { FlatList } from 'react-native';

import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useTheme } from '@/theme';

import { transformQuestionToListening } from '@/services/education/transformers';
import { clearLearningDraft } from '@/services/offline/drafts';

import { QuestionGridModal, SubmitConfirmModal } from '../../components';
import {
  usePracticeDialogs,
  usePracticeExit,
} from '../../components/practiceControls';
import { PracticeHeader } from '../../components/PracticeHeader';
import {
  PracticeScreen,
  PracticeStatus,
} from '../../components/PracticeScreen';
import {
  practiceContent,
  PracticeFooter,
  PracticeHint,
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
  const { backgrounds } = useTheme();
  const {
    answers,
    bookmarks,
    draftKey,
    handleSelectOption,
    handleToggleBookmark,
    isLoading,
    questions,
  } = usePracticeSet(
    'LISTENING',
    hskLevel,
    practiceSetId,
    transformQuestionToListening,
  );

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

  const { closeDialog, gridDialog, openGrid, openSubmit, submitDialog } =
    usePracticeDialogs();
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
  const handleConfirmSubmit = () => {
    closeDialog();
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

  const handleExit = usePracticeExit(
    onBack,
    !isLoading && questions.length > 0,
  );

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
      <PracticeStatus loading={isLoading} onBack={onBack} variant="listening" />
    );
  }

  return (
    <PracticeScreen markActivity={handleActivity}>
      <PracticeHeader
        completed={answeredCount}
        onBack={handleExit}
        onOpenGrid={openGrid}
        onSubmit={openSubmit}
        submitLabel={submitLabel}
        subtitle={`${answeredCount}/${totalCount} mục đã làm`}
        title="Luyện tập kỹ năng nghe"
        total={totalCount}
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
        {...submitDialog}
        confirmButtonText={submitLabel}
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
      />

      {/* Grid Modal */}
      <QuestionGridModal
        {...gridDialog}
        items={gridItems}
        onSelectItem={(item) => {
          handleGridPress(String(item.id));
        }}
      />
    </PracticeScreen>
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
