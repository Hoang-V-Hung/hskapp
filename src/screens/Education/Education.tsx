import { TabScrollView } from '@/components/templates/TabScrollView';
// @refresh reset
import type { ListeningSubmission } from './Skills/Listening/ListeningPracticeResultView';
import type { ReadingSubmission } from './Skills/Reading/ReadingPracticeResultView';
import type { WritingSubmission } from './Skills/Writing/WritingPracticeResultView';
import type {
  EducationViewMode,
  ExamResult,
  SkillType,
  SpeakingPracticeResult,
} from './types';
import type { RecommendedLessonTarget } from '@/services/education/types';
import type { ScrollView } from 'react-native';

import { useScrollToTop } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Paths } from '@/navigation/paths';
import type { LearnScreenParameters } from '@/navigation/types';
import { useScreenBackHandler } from '@/navigation/useScreenBackHandler';
import { useTheme } from '@/theme';

import { useHideCompanion } from '@/screens/Companion/visibility';

import { RECOMMENDED_SKILLS } from '@/services/education/recommendedLessons';
import { toAppSkill } from '@/services/education/transformers';
import {
  practiceContext,
  recordLearningResult,
  savedResults,
} from '@/services/offline/sync';

import { EducationHeader } from './components/EducationHeader';
import { EducationSegment } from './components/EducationSegment';
import { HskLevelGridView } from './Exams/components/HskLevelGridView';
import { HskExamListView } from './Exams/Hsk/HskExamListView';
import { HskExamResultView } from './Exams/Hsk/HskExamResultView';
import { HskExamTestView } from './Exams/Hsk/HskExamTestView';
import { PracticeSetup } from './Skills/components/PracticeSetup';
import { SkillPracticeView } from './Skills/components/SkillPracticeView';
import { ListeningPracticeResultView } from './Skills/Listening/ListeningPracticeResultView';
import { ListeningPracticeView } from './Skills/Listening/ListeningPracticeView';
import { ReadingPracticeResultView } from './Skills/Reading/ReadingPracticeResultView';
import { ReadingPracticeView } from './Skills/Reading/ReadingPracticeView';
import { SpeakingPracticeResultView } from './Skills/Speaking/SpeakingPracticeResultView';
import { SpeakingPracticeView } from './Skills/Speaking/SpeakingPracticeView';
import { WritingPracticeFlashcardView } from './Skills/Writing/WritingPracticeFlashcardView';
import { WritingPracticeResultView } from './Skills/Writing/WritingPracticeResultView';
import { WritingPracticeView } from './Skills/Writing/WritingPracticeView';

type PracticeResult =
  | { kind: 'listening_practice'; result: ListeningSubmission }
  | { kind: 'reading_practice'; result: ReadingSubmission }
  | {
      kind: 'speaking_practice';
      result: SpeakingPracticeResult;
      review: SpeakingPracticeResult['review'];
    }
  | { kind: 'writing_practice'; result: WritingSubmission };

export function EducationContent({
  route = undefined,
}: {
  readonly route?: { params?: LearnScreenParameters };
}) {
  const [viewMode, setViewMode] = useState<EducationViewMode>('main');
  useHideCompanion(
    Paths.Learn,
    viewMode === 'examTest' ? 'timed' : viewMode !== 'main',
  );
  const { backgrounds, layout } = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [selectedSkill, setSelectedSkill] = useState<SkillType>('NGHE');
  const [selectedHsk, setSelectedHsk] = useState<number>(1);
  const [activeExamId, setActiveExamId] = useState<string | null>(null);
  const [examDuration, setExamDuration] = useState<number>(30);
  const [examResults, setExamResults] = useState<Record<string, ExamResult>>(
    () => savedResults() as Record<string, ExamResult>,
  );
  const [practiceResult, setPracticeResult] = useState<PracticeResult>();

  const [practiceHsk, setPracticeHsk] = useState<number>(1);
  const [practiceTopic, setPracticeTopic] = useState<string>('');
  const [practiceSetId, setPracticeSetId] = useState(0);
  const [writingWordOrder, setWritingWordOrder] = useState<string[]>([]);
  const mainScroll = useRef<ScrollView>(null);
  useScrollToTop(mainScroll);

  const startLesson = React.useCallback((lesson: RecommendedLessonTarget) => {
    if (
      !RECOMMENDED_SKILLS.includes(lesson.skill) ||
      !Number.isInteger(lesson.hskLevel) ||
      lesson.hskLevel < 1 ||
      lesson.hskLevel > 9
    )
      return;
    setSelectedSkill(toAppSkill(lesson.skill));
    setPracticeHsk(lesson.hskLevel);
    setPracticeTopic(lesson.topic);
    if (lesson.skill === 'WRITING' && lesson.topic) {
      setWritingWordOrder([]);
      setViewMode('skillFlashcard');
    } else if (lesson.skill === 'SPEAKING' && lesson.topic) {
      setViewMode('skillPractice');
    } else if (lesson.practiceSetId && lesson.practiceSetId > 0) {
      setPracticeSetId(lesson.practiceSetId);
      setViewMode('skillPractice');
    } else {
      setViewMode('skillSetup');
    }
  }, []);

  const recommendation = route?.params;
  const recommendationKey = recommendation
    ? JSON.stringify([
        recommendation.timestamp ?? 0,
        recommendation.targetView,
        recommendation.recommendedLesson?.skill,
        recommendation.recommendedLesson?.hskLevel,
        recommendation.recommendedLesson?.topic,
        recommendation.recommendedLesson?.practiceSetId,
      ])
    : undefined;
  const handledRecommendation = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!recommendation || handledRecommendation.current === recommendationKey)
      return;
    if (
      recommendation.targetView !== 'skills' &&
      !recommendation.recommendedLesson
    )
      return;
    handledRecommendation.current = recommendationKey;
    setActiveTab(0);
    const lesson = recommendation.recommendedLesson;
    if (!lesson) {
      setViewMode('main');
      return;
    }
    startLesson(lesson);
  }, [recommendation, recommendationKey, startLesson]);

  const handleSelectHskLevel = (level: number) => {
    setSelectedHsk(level);
    setViewMode('examList');
  };

  const handleBackFromExamList = () => {
    setViewMode('main');
  };

  const handleStartExamTest = (examId: string, duration: number) => {
    setActiveExamId(examId);
    setExamDuration(duration);
    setViewMode('examTest');
  };

  const handleBackFromTest = () => {
    setActiveExamId(null);
    setViewMode('examList');
  };

  const handleSubmitExam = (result: ExamResult) => {
    const localAttemptId = recordLearningResult(
      result.examId,
      { ...result },
      {
        kind: 'exam',
        sourceId: Number(result.examId),
        title: `Đề HSK ${selectedHsk}`,
      },
    );
    setExamResults((prev) => ({
      ...prev,
      [result.examId]: { ...result, localAttemptId },
    }));
    setViewMode('examResult');
  };

  const handleReviewExam = () => {
    const confirmed = savedResults()[activeExamId || ''] as
      ExamResult | undefined;
    if (activeExamId && confirmed)
      setExamResults((previous) => ({
        ...previous,
        [activeExamId]: confirmed,
      }));
    setViewMode('examReview');
  };

  const handleRetakeExam = () => {
    setViewMode('examTest');
  };

  const handleViewResult = (examId: string) => {
    setActiveExamId(examId);
    setViewMode('examResult');
  };

  useScreenBackHandler(() => {
    if (viewMode === 'examResult') handleBackFromTest();
    else if (viewMode === 'examList' || viewMode === 'skillSetup')
      setViewMode('main');
    else if (
      viewMode === 'skillFlashcard' ||
      viewMode === 'skillPracticeResult'
    )
      setViewMode('skillSetup');
    else return false;
    return true;
  }, !['main', 'examTest', 'examReview', 'skillPractice'].includes(viewMode));

  if (viewMode === 'examResult' && activeExamId) {
    return (
      <HskExamResultView
        hskLevel={selectedHsk}
        result={examResults[activeExamId]}
        onBack={handleBackFromTest}
        onReview={handleReviewExam}
        onRetake={handleRetakeExam}
      />
    );
  }

  if (viewMode === 'examReview' && activeExamId) {
    return (
      <HskExamTestView
        examId={activeExamId}
        durationMin={examDuration}
        onBack={() => setViewMode('examResult')}
        isReviewMode={true}
        reviewAnswers={examResults[activeExamId]?.answers}
        reviewQuestions={examResults[activeExamId]?.questions}
      />
    );
  }

  if (viewMode === 'examTest' && activeExamId) {
    return (
      <HskExamTestView
        examId={activeExamId}
        durationMin={examDuration}
        onBack={handleBackFromTest}
        onSubmit={handleSubmitExam}
      />
    );
  }

  if (viewMode === 'examList') {
    return (
      <HskExamListView
        hskLevel={selectedHsk}
        onBack={handleBackFromExamList}
        onSelectExam={handleStartExamTest}
        examResults={examResults}
        onViewResult={handleViewResult}
      />
    );
  }

  if (viewMode === 'skillSetup') {
    return (
      <PracticeSetup
        key={selectedSkill}
        hskLevel={practiceHsk}
        onBack={() => setViewMode('main')}
        onSelectHsk={setPracticeHsk}
        onStart={startLesson}
        skill={selectedSkill}
      />
    );
  }

  if (viewMode === 'skillFlashcard') {
    return (
      <WritingPracticeFlashcardView
        hskLevel={practiceHsk}
        topic={practiceTopic}
        onBack={() => setViewMode('skillSetup')}
        onFinishFlashcards={(wordOrder) => {
          setWritingWordOrder(wordOrder);
          setViewMode('skillPractice');
        }}
      />
    );
  }

  if (viewMode === 'skillPractice') {
    const finish = (submission: PracticeResult) => {
      const { kind, result } = submission;
      if (kind === 'speaking_practice') {
        recordLearningResult(
          kind,
          { ...result },
          {
            title: `Luyện nói HSK ${practiceHsk}`,
          },
        );
      } else {
        const context =
          kind === 'writing_practice'
            ? { title: `Luyện viết HSK ${practiceHsk}` }
            : practiceContext(practiceSetId);
        recordLearningResult(kind, result, context);
      }
      setPracticeResult(submission);
      setViewMode('skillPracticeResult');
    };
    const common = {
      hskLevel: practiceHsk,
      onBack: () => setViewMode('skillSetup'),
    };
    switch (selectedSkill) {
      case 'DOC': {
        return (
          <ReadingPracticeView
            {...common}
            key={`${practiceHsk}:${practiceSetId}`}
            practiceSetId={practiceSetId}
            onSubmit={(result) => finish({ kind: 'reading_practice', result })}
          />
        );
      }
      case 'NGHE': {
        return (
          <ListeningPracticeView
            {...common}
            key={`${practiceHsk}:${practiceSetId}`}
            practiceSetId={practiceSetId}
            onSubmit={(result) =>
              finish({ kind: 'listening_practice', result })
            }
          />
        );
      }
      case 'NOI': {
        return (
          <SpeakingPracticeView
            {...common}
            key={`${practiceHsk}:${practiceTopic}`}
            topic={practiceTopic}
            onSubmit={(result, review) =>
              finish({
                kind: 'speaking_practice',
                result,
                review,
              })
            }
          />
        );
      }
      case 'VIET': {
        return (
          <WritingPracticeView
            {...common}
            topic={practiceTopic}
            wordOrder={writingWordOrder}
            onSubmit={(result) => finish({ kind: 'writing_practice', result })}
          />
        );
      }
    }
  }

  if (viewMode === 'skillPracticeResult' && practiceResult) {
    const actions = {
      onBackToSetup: () => setViewMode('skillSetup'),
      onRetake: () => setViewMode('skillPractice'),
    };
    switch (practiceResult.kind) {
      case 'listening_practice': {
        return (
          <ListeningPracticeResultView
            {...actions}
            {...practiceResult.result}
          />
        );
      }
      case 'reading_practice': {
        return (
          <ReadingPracticeResultView {...actions} {...practiceResult.result} />
        );
      }
      case 'speaking_practice': {
        return (
          <SpeakingPracticeResultView
            {...actions}
            result={{ ...practiceResult.result, review: practiceResult.review }}
          />
        );
      }
      case 'writing_practice': {
        return (
          <WritingPracticeResultView {...actions} {...practiceResult.result} />
        );
      }
    }
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[layout.flex_1, backgrounds.studyPaper]}
    >
      <TabScrollView grow paddingBottom={16} ref={mainScroll}>
        <EducationHeader exams={activeTab === 1} />
        <EducationSegment
          options={['Luyện tập kỹ năng', 'Đề thi HSK']}
          selectedIndex={activeTab}
          onChange={setActiveTab}
        />
        {activeTab === 0 ? (
          <SkillPracticeView
            selectedSkill={selectedSkill}
            onSelectSkill={(skill) => {
              setSelectedSkill(skill);
              setViewMode('skillSetup');
            }}
          />
        ) : (
          <HskLevelGridView onSelectLevel={handleSelectHskLevel} />
        )}
      </TabScrollView>
    </SafeAreaView>
  );
}

export default EducationContent;
