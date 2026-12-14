// @refresh reset
import { useQuestionResponses } from '../../components/useQuestionResponses';
import type { SharedAudioRow } from '../../components/sharedAudioRows';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Text,
  View,
} from 'react-native';

import { useStudyTimer } from '@/hooks/useStudyTimer';
import { ms, useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import {
  QuestionGridModal,
  QuestionGridSection,
  SubmitConfirmModal,
} from '@/screens/Education/components';

import {
  hasExamAnswer,
  hasExamAnswerKey,
  isExamAnswerCorrect,
} from '@/services/exams/answers';
import { AppAlert } from '@/services/feedback/appAlert';
import {
  clearLearningDraft,
  readLearningDraft,
  remainingExamSeconds,
  useLearningDraft,
} from '@/services/offline/drafts';

import { usePracticeDialogs, usePracticeExit } from '../../components/practiceControls';
import { PracticeHeader } from '../../components/PracticeHeader';
import { PracticeScreen, PracticeStatus } from '../../components/PracticeScreen';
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
import { HskExamQuestionCard } from './HskExamQuestionCard';

interface Props {
  examId: string;
  durationMin: number;
  onBack: () => void;
  onSubmit?: (result: any) => void;
  isReviewMode?: boolean;
  reviewAnswers?: Record<string, string>;
  reviewQuestions?: ExamQuestion[];
}

const ExamTimer = ({
  deadline,
  onExpire,
}: {
  deadline: number;
  onExpire: () => void;
}) => {
  const { colors } = useTheme();
  const remaining = () => remainingExamSeconds(deadline);
  const [timeLeft, setTimeLeft] = useState(remaining);
  const callback = React.useRef(onExpire);
  callback.current = onExpire;
  const expired = React.useRef(false);

  useEffect(() => {
    const tick = () => setTimeLeft(remainingExamSeconds(deadline));
    tick();
    const timerId = setInterval(tick, 1000);
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(timerId);
      foreground.remove();
    };
  }, [deadline]);
  useEffect(() => {
    if (timeLeft === 0 && !expired.current) {
      expired.current = true;
      callback.current();
    }
  }, [timeLeft]);

  const m = Math.floor(timeLeft / 60);
  const s = timeLeft % 60;

  return (
    <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
      <StudyIcon
        name="clock"
        color={timeLeft <= 60 ? colors.red500 : colors.primaryAction}
        size={16}
      />
      <Text
        style={{
          fontSize: ms(14),
          fontWeight: '700',
          fontVariant: ['tabular-nums'],
          color: timeLeft <= 60 ? colors.red500 : colors.primaryAction,
        }}
      >
        {`${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`}
      </Text>
    </View>
  );
};

import { ExamResponseMismatchError, examsApi } from '@/services/exams/api';
import { transformBackendExamToApp } from '@/services/exams/transformers';
import { OfflineUnavailableError } from '@/services/offline/transport';

import { ExamQuestion, HskExam } from '../../types';

export const HskExamTestView = ({ examId, durationMin, onBack, onSubmit, isReviewMode, reviewAnswers, reviewQuestions }: Props) => {
  const { colors } = useTheme();
  const { answers, bookmarks, handleSelectOption, handleToggleBookmark, restoreResponses } =
    useQuestionResponses(reviewAnswers, isReviewMode);
  const draftKey = `exam:${examId}`;
  const deadline = React.useRef(readLearningDraft(draftKey).deadline || Date.now() + durationMin * 60000).current;
  const submitted = React.useRef(false);
  const [fullExam, setFullExam] = useState<HskExam | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const onBackRef = React.useRef(onBack);
  onBackRef.current = onBack;

  const examLevel = fullExam?.level || 1;

  useEffect(() => {
    let cancelled = false;
    const fetchExam = async () => {
      try {
        setIsLoading(true);
        const res = await examsApi.openExam(Number(examId));
        if (cancelled) return;
        if (res.access?.canAttempt !== true) {
          AppAlert.warning('Đề thi chưa được mở khóa', 'Bạn cần mở khóa đề trước khi làm bài.', [{ text: 'OK', onPress: () => onBackRef.current() }]);
          return;
        }
        const examApp = transformBackendExamToApp(res);
        if (cancelled) return;
        if (examApp.unsupportedSkills?.length || !examApp.questions?.length) {
          AppAlert.warning('Đề thi chưa được hỗ trợ', examApp.unsupportedSkills?.length ? 'Đề này có kỹ năng Nói mà giao diện hiện tại chưa hỗ trợ.' : 'Đề thi chưa có câu hỏi.', [{ text: 'OK', onPress: () => onBackRef.current() }]);
          setFullExam(null);
          return;
        }
        const hasGradedReview = reviewQuestions?.length && reviewQuestions.every(question => question.requiresManualReview || hasExamAnswerKey(question));
        setFullExam(isReviewMode && hasGradedReview ? { ...examApp, questions: reviewQuestions } : examApp);
        const draft = isReviewMode ? {} : readLearningDraft(draftKey);
        restoreResponses({ ...draft, answers: reviewAnswers ?? draft.answers });
      } catch (err) {
        if (!cancelled) { setFullExam(null); AppAlert.error('Không thể tải đề thi', err instanceof ExamResponseMismatchError || err instanceof OfflineUnavailableError ? err.message : 'Vui lòng kiểm tra kết nối.', [{ text: 'OK', onPress: () => onBackRef.current() }]); }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchExam();
    return () => { cancelled = true; };
  }, [draftKey, examId, isReviewMode, reviewQuestions, reviewAnswers, restoreResponses]);

  const studyTimer = useStudyTimer(!isLoading && !isReviewMode && (fullExam?.questions?.length ?? 0) > 0, 'hsk_exam');
  const questions = useMemo(() => fullExam?.questions || [], [fullExam]);
  const questionRows = useMemo(() => buildSharedAudioRows(questions, question => question.type === 'LISTENING'), [questions]);
  const stickyHeaders = useMemo(() => audioStickyHeaderIndices(questionRows, 1), [questionRows]);
  const { listRef: flatListRef, scrollToQuestion, rememberHeaderHeight, onScrollToIndexFailed } = useAudioListScroll(questionRows);

  
  useLearningDraft(draftKey, !isLoading && !isReviewMode && questions.length > 0, { answers, bookmarks, deadline });
  const { closeDialog, gridDialog, openGrid, openSubmit, submitDialog } =
    usePracticeDialogs();
  const [currentQuestionId, setCurrentQuestionId] = useState<string | null>(null);
  

  const onViewableItemsChanged = React.useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const firstQuestion = viewableItems.find((item: any) => item.item.kind === 'question');
      if (firstQuestion) setCurrentQuestionId(firstQuestion.item.question.id);
    }
  }).current;
  const viewabilityConfig = React.useRef({ itemVisiblePercentThreshold: 50 }).current;

  const handleConfirmSubmit = () => {
    closeDialog();
    if (!onSubmit || !questions.length || submitted.current) return;
    const gradedQuestions = questions.filter(question => !question.requiresManualReview && hasExamAnswerKey(question));
    
    let correct = 0;
    let listCorrect = 0;
    let readCorrect = 0;
    let writeCorrect = 0;

    questions.forEach(q => {
      if (isExamAnswerCorrect(q, answers[q.id])) {
        correct++;
        if (q.type === 'LISTENING') listCorrect++;
        else if (q.type === 'READING') readCorrect++;
        else writeCorrect++;
      }
    });

    const result = {
      examId,
      pendingSync: true,
      score: gradedQuestions.length && gradedQuestions.every(hasExamAnswerKey) ? Math.round((correct / gradedQuestions.length) * 100) : null,
      gradedCount: gradedQuestions.length,
      manualCount: questions.length - gradedQuestions.length,
      correctCount: correct,
      totalCount: questions.length,
      listeningCorrect: listCorrect,
      readingCorrect: readCorrect,
      writingCorrect: writeCorrect,
      date: new Date().toLocaleDateString('vi-VN'),
      answers,
      questions: questions.map(question => hasExamAnswerKey(question) ? question : { ...question, requiresManualReview: true }),
      durationInSeconds: studyTimer.takeSeconds(),
    };
    
    submitted.current = true;
    try { onSubmit(result); clearLearningDraft(draftKey); }
    catch { submitted.current = false; AppAlert.error('Chưa lưu được bài thi', 'Bài làm vẫn được giữ trên máy. Hãy kiểm tra bộ nhớ và thử nộp lại.'); }
  };

  const handleGridPress = (qId: string) => {
    const dataIndex = questionRows.findIndex(row => row.kind === 'question' && row.question.id === qId);
    const row = questionRows[dataIndex];
    scrollToQuestion(dataIndex, row?.kind === 'question' ? row.sharedAudioHeaderId : undefined);
  };

  const answeredCount = questions.filter((q) =>
    hasExamAnswer(answers[q.id]),
  ).length;
  const totalCount = questions.length;
  const reviewGraded = isReviewMode
    ? questions.filter((q) => !q.requiresManualReview && hasExamAnswerKey(q))
    : [];
  const remainingCount = totalCount - answeredCount;

  const gridSections = useMemo((): QuestionGridSection[] => {
    const mapQuestion = (q: typeof questions[0]) => {
      const isAnswered = hasExamAnswer(answers[q.id]);
      const isBookmarked = !!bookmarks[q.id];
      const isCurrent = q.id === currentQuestionId;
      let isCorrect: boolean | undefined = undefined;
      if (isReviewMode && isAnswered && !q.requiresManualReview) {
        isCorrect = isExamAnswerCorrect(q, answers[q.id]);
      }
      return {
        id: q.id,
        index: q.index,
        isAnswered,
        isBookmarked,
        isCurrent,
        isCorrect,
        requiresManualReview: q.requiresManualReview,
      };
    };

    return [
      {
        key: 'listening',
        title: 'Nghe',
        items: questions.filter(q => q.type === 'LISTENING').map(mapQuestion),
      },
      {
        key: 'reading',
        title: 'Đọc',
        items: questions.filter(q => q.type === 'READING').map(mapQuestion),
      },
      {
        key: 'writing',
        title: 'Viết',
        items: questions.filter(q => q.type === 'WRITING').map(mapQuestion),
      },
    ].filter(section => section.items.length > 0);
  }, [questions, answers, bookmarks, currentQuestionId, isReviewMode]);

  const handleExit = usePracticeExit(onBack, !isLoading && questions.length > 0 && !isReviewMode, 'exam');

  const renderItem = useCallback(
    ({ item }: { item: SharedAudioRow<ExamQuestion> }) => {
      if (item.kind === 'audio_header')
        return (
          <SharedAudioHeader
            prominent
            url={item.audioUrl}
            label={item.label}
            onHeight={(height) => rememberHeaderHeight(item.id, height)}
          />
        );
      if (item.kind === 'audio_end') return <SharedAudioEnd />;
      return (
        <HskExamQuestionCard
          question={item.question}
          showAudio={!item.sharedAudioHeaderId}
          selectedOptionId={answers[item.question.id]}
          onSelectOption={handleSelectOption}
          bookmarked={bookmarks[item.question.id]}
          onToggleBookmark={handleToggleBookmark}
          isReviewMode={isReviewMode}
        />
      );
    },
    [
      answers,
      bookmarks,
      handleSelectOption,
      handleToggleBookmark,
      isReviewMode,
      rememberHeaderHeight,
    ],
  );

  if (isLoading) {
    return <PracticeStatus loading={isLoading} onBack={onBack} variant="exam" />;
  }

  return (
    <PracticeScreen markActivity={studyTimer.markActivity}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <PracticeHeader
          completed={answeredCount}
          total={totalCount}
          title={
            isReviewMode
              ? `Xem lại đề HSK ${examLevel}`
              : `Đề thi HSK ${examLevel}`
          }
          subtitle={`${answeredCount}/${totalCount} câu đã làm`}
          onBack={handleExit}
          onOpenGrid={() => {
            Keyboard.dismiss();
            openGrid();
          }}
          onSubmit={isReviewMode ? onBack : openSubmit}
          submitLabel={isReviewMode ? 'Về kết quả' : 'Nộp bài'}
          timer={
            !isReviewMode ? (
              <ExamTimer deadline={deadline} onExpire={handleConfirmSubmit} />
            ) : undefined
          }
        />

        {/* Main Content */}
        <FlatList
          ref={flatListRef}
          data={questionRows}
          keyExtractor={(item) => item.id}
          stickyHeaderIndices={stickyHeaders}
          removeClippedSubviews={false}
          style={{ backgroundColor: colors.primaryLight }}
          contentContainerStyle={practiceContent}
          ListHeaderComponent={
            <PracticeHint>
              {isReviewMode
                ? 'Đối chiếu đáp án và xem lại các câu đã làm.'
                : 'Chạm vào cờ để đánh dấu câu cần xem lại.'}
            </PracticeHint>
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          renderItem={renderItem}
          onScrollToIndexFailed={onScrollToIndexFailed}
          ListFooterComponent={
            <PracticeFooter
              completed={answeredCount}
              total={totalCount}
              unit="câu"
              message={
                isReviewMode && reviewGraded.length
                  ? `Đúng ${reviewGraded.filter((q) => isExamAnswerCorrect(q, answers[q.id])).length}/${reviewGraded.length} câu chấm tự động.`
                  : undefined
              }
              onSubmit={isReviewMode ? onBack : openSubmit}
              submitLabel={isReviewMode ? 'Về kết quả' : 'Nộp bài'}
            />
          }
        />

        {/* Grid Modal */}
        <QuestionGridModal
          {...gridDialog}
          subtitle="Câu hỏi"
          sections={gridSections}
          isReviewMode={isReviewMode}
          onSelectItem={(item) => handleGridPress(String(item.id))}
        />

        {/* Submit Confirm Modal */}
        <SubmitConfirmModal
          {...submitDialog}
          onConfirm={handleConfirmSubmit}
          remainingCount={remainingCount}
        />
      </KeyboardAvoidingView>
    </PracticeScreen>
  );
};
