import type { SkillTopicSummary } from '@/services/education/types';

import React, { useState } from 'react';

import { educationApi } from '@/services/education/api';

import { HskLevelSelector, PracticeTopicPicker } from '../components';
import { PracticeSetup } from '../components/PracticeSetup';

type Props = {
  readonly hskLevel: number;
  readonly onBack: () => void;
  readonly onSelectHsk: (hskLevel: number) => void;
  readonly onStartPractice: (hskLevel: number, topic: string) => void;
};

export function SpeakingPracticeSetupView({
  hskLevel,
  onBack,
  onSelectHsk,
  onStartPractice,
}: Props) {
  const [topics, setTopics] = useState<SkillTopicSummary[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string>('');

  React.useEffect(() => {
    let cancelled = false;
    const fetchTopics = async () => {
      try {
        const topicList = await educationApi.getTopicsForSkill(
          'SPEAKING',
          hskLevel,
        );
        if (cancelled) return;
        setTopics(topicList);
        if (topicList.length > 0) {
          setSelectedTopic(topicList[0].topicKey);
        } else {
          setSelectedTopic('');
        }
      } catch (error) {
        console.warn('Failed to fetch topics', error);
      }
    };
    void fetchTopics();
    return () => {
      cancelled = true;
    };
  }, [hskLevel]);

  const handleHskChange = (level: number) => {
    if (level === hskLevel) return;
    setTopics([]);
    setSelectedTopic('');
    onSelectHsk(level);
  };
  const canStart = topics.some(
    (topic) => topic.topicKey === selectedTopic && topic.hskLevel === hskLevel,
  );

  return (
    <PracticeSetup
      description="Nghe mẫu và ghi âm để luyện phát âm."
      disabled={!canStart}
      onBack={onBack}
      onStart={() => {
        if (canStart) onStartPractice(hskLevel, selectedTopic);
      }}
      skill="NOI"
    >
      <HskLevelSelector onSelectHsk={handleHskChange} selectedHsk={hskLevel} />

      <PracticeTopicPicker
        onSelectTopic={setSelectedTopic}
        selectedTopic={selectedTopic}
        topics={topics}
      />
    </PracticeSetup>
  );
}
