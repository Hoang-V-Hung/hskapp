// @refresh reset
import type { SkillPracticeSetSummary } from '@/services/education/types';

import React, { useState } from 'react';

import { educationApi } from '@/services/education/api';

import { HskLevelSelector, TopicPickerModal } from '../components';
import { PracticeSetup } from '../components/PracticeSetup';

const describeListeningSet = (set: SkillPracticeSetSummary): string =>
  `${set.questionCount} câu luyện tập`;

const listeningSetGroup = (set: SkillPracticeSetSummary): string => {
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

export function ListeningPracticeSetupView({ onBack, onStartPractice }: Props) {
  const [selectedHsk, setSelectedHsk] = useState<number>(1);
  const [practiceSets, setPracticeSets] = useState<SkillPracticeSetSummary[]>(
    [],
  );
  const [selectedSetId, setSelectedSetId] = useState<number>();
  const selectedSet = practiceSets.find(
    (set) =>
      set.id === selectedSetId &&
      set.hskLevel === selectedHsk &&
      set.skill === 'LISTENING',
  );

  React.useEffect(() => {
    let cancelled = false;
    const fetchPracticeSets = async () => {
      try {
        const sets = await educationApi.getPracticeSetSummaries(
          'LISTENING',
          selectedHsk,
        );
        if (cancelled) return;
        setPracticeSets(sets);
        setSelectedSetId(sets[0]?.id);
      } catch (error) {
        console.warn('Failed to fetch listening practice sets', error);
      }
    };
    void fetchPracticeSets();
    return () => {
      cancelled = true;
    };
  }, [selectedHsk]);

  return (
    <PracticeSetup
      description="Nghe audio và luyện tập theo bài."
      disabled={!selectedSet?.questionCount}
      onBack={onBack}
      onStart={() => {
        if (selectedSet?.questionCount)
          onStartPractice(selectedSet.hskLevel, selectedSet.id);
      }}
      skill="NGHE"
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
        emptyMessage="Chưa có bộ luyện nghe cho cấp HSK này."
        getTopicDescription={describeListeningSet}
        getTopicGroup={listeningSetGroup}
        getTopicKey={(set) => set.id}
        getTopicLabel={(set) => set.title}
        isSelected={(set) => set.id === selectedSetId}
        modalTitle="Chọn bài luyện nghe"
        onSelectTopic={(set) => {
          setSelectedSetId(set.id);
        }}
        selectedDescription={
          selectedSet ? describeListeningSet(selectedSet) : undefined
        }
        selectedLabel={selectedSet?.title ?? 'Chọn bài luyện nghe'}
        skill="NGHE"
        title="Chọn bài luyện nghe"
        topics={practiceSets}
      />
    </PracticeSetup>
  );
}
