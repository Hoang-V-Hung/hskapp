import React, { useState } from 'react';

import { AppAlert } from '@/services/feedback/appAlert';
import { vocabularyApi } from '@/services/vocabulary/api';

import { HskLevelSelector, TopicPickerModal } from '../components';
import { PracticeSetup } from '../components/PracticeSetup';

type Props = {
  readonly hskLevel: number;
  readonly onBack: () => void;
  readonly onSelectHsk: (hskLevel: number) => void;
  readonly onStart: (hskLevel: number, topicId: string) => void;
};

type WritingPracticeTopic = {
  id: string;
  title: string;
  wordCount: number;
};

export function WritingPracticeSetupView({
  hskLevel,
  onBack,
  onSelectHsk,
  onStart,
}: Props) {
  const [topics, setTopics] = useState<WritingPracticeTopic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<WritingPracticeTopic>();

  React.useEffect(() => {
    let cancelled = false;
    const fetchTopics = async () => {
      try {
        const topicList = await vocabularyApi.getTopicsForWriting(hskLevel);
        if (cancelled) return;

        setTopics(topicList);
        if (topicList.length > 0) {
          setSelectedTopic(topicList[0]);
        }
      } catch {
        if (!cancelled)
          AppAlert.error(
            'Không thể tải chủ đề',
            'Vui lòng kiểm tra kết nối và mở lại bài luyện.',
          );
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
    setSelectedTopic(undefined);
    onSelectHsk(level);
  };

  return (
    <PracticeSetup
      description="Tập viết từ vựng theo chủ đề."
      disabled={!selectedTopic}
      onBack={onBack}
      onStart={() => {
        if (selectedTopic) onStart(hskLevel, selectedTopic.id);
      }}
      skill="VIET"
    >
      <HskLevelSelector onSelectHsk={handleHskChange} selectedHsk={hskLevel} />

      <TopicPickerModal
        getTopicKey={(t) => t.id}
        getTopicLabel={(t) => `${t.title} (${t.wordCount} từ)`}
        isSelected={(t) => selectedTopic?.id === t.id}
        modalTitle="Chọn bài luyện viết"
        onSelectTopic={setSelectedTopic}
        selectedDescription={
          selectedTopic ? `${selectedTopic.wordCount} từ luyện viết` : undefined
        }
        selectedLabel={selectedTopic?.title ?? 'Chọn chủ đề'}
        skill="VIET"
        title="Chọn bài luyện viết"
        topics={topics}
      />
    </PracticeSetup>
  );
}
