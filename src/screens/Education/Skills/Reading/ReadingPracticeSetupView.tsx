import type { SkillPracticeSetSummary } from '@/services/education/types';

import React, { useState } from 'react';

import { educationApi } from '@/services/education/api';

import { HskLevelSelector, TopicPickerModal } from '../components';
import { PracticeSetup } from '../components/PracticeSetup';

const describeReadingSet = (set: SkillPracticeSetSummary): string => {
  const individualCount = set.questionCount - set.groupedExerciseCount;
  if (!set.groupedExerciseCount) return `${set.questionCount} câu luyện tập`;
  const grouped = `${set.groupedExerciseCount} bài luyện tổng hợp`;
  return individualCount > 0
    ? `${individualCount} câu luyện tập · ${grouped}`
    : `${grouped} · Gồm nhiều mục trong hình`;
};

const readingSetGroup = (set: SkillPracticeSetSummary): string => {
  const labels = {
    other: 'Bài luyện khác',
    textbook: 'Sách bài tập',
    vocabulary: 'Ôn từ vựng (biên soạn)',
  };
  return `HSK ${set.hskLevel} · ${labels[set.sourceKind]}`;
};

type Props = {
  readonly onBack: () => void;
  readonly onStartPractice: (hskLevel: number, practiceSetId: number) => void;
};

export function ReadingPracticeSetupView({ onBack, onStartPractice }: Props) {
  const [selectedHsk, setSelectedHsk] = useState<number>(1);
  const [practiceSets, setPracticeSets] = useState<SkillPracticeSetSummary[]>(
    [],
  );
  const [selectedSetId, setSelectedSetId] = useState<number>();
  const selectedSet = practiceSets.find(
    (set) =>
      set.id === selectedSetId &&
      set.skill === 'READING' &&
      set.hskLevel === selectedHsk,
  );

  React.useEffect(() => {
    let cancelled = false;
    const fetchTopics = async () => {
      try {
        const sets = await educationApi.getPracticeSetSummaries(
          'READING',
          selectedHsk,
        );
        if (cancelled) return;
        setPracticeSets(sets);
        setSelectedSetId(sets[0]?.id);
      } catch (error) {
        console.warn('Failed to fetch topics', error);
      }
    };
    void fetchTopics();
    return () => {
      cancelled = true;
    };
  }, [selectedHsk]);

  return (
    <PracticeSetup
      description="Đọc bài và chọn đáp án đúng."
      disabled={!selectedSet?.questionCount}
      onBack={onBack}
      onStart={() => {
        if (selectedSet) onStartPractice(selectedSet.hskLevel, selectedSet.id);
      }}
      skill="DOC"
    >
      <HskLevelSelector
        onSelectHsk={(level) => {
          if (selectedHsk === level) return;
          setSelectedSetId(undefined);
          setPracticeSets([]);
          setSelectedHsk(level);
        }}
        selectedHsk={selectedHsk}
      />

      <TopicPickerModal
        description="Chọn một bộ bài luyện và làm các câu hỏi trong bộ đó."
        emptyMessage="Chưa có bộ luyện đọc cho cấp HSK này."
        getTopicDescription={describeReadingSet}
        getTopicGroup={readingSetGroup}
        getTopicKey={(set) => set.id}
        getTopicLabel={(set) => set.title}
        isSelected={(set) => set.id === selectedSetId}
        modalTitle="Chọn bài luyện đọc"
        onSelectTopic={(set) => {
          setSelectedSetId(set.id);
        }}
        selectedDescription={
          selectedSet ? describeReadingSet(selectedSet) : undefined
        }
        selectedLabel={selectedSet?.title ?? 'Chọn bài luyện đọc'}
        skill="DOC"
        title="Chọn bài luyện đọc"
        topics={practiceSets}
      />
    </PracticeSetup>
  );
}
