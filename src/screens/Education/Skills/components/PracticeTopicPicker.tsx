import type { SkillTopicSummary } from '@/services/education/types';

import { TopicPickerModal } from './TopicPickerModal';

type Props = {
  readonly onSelectTopic: (topic: string) => void;
  readonly selectedTopic: string;
  readonly topics: SkillTopicSummary[];
};

const categoryLabels = {
  other: 'Bài luyện khác',
  textbook: 'Bài theo giáo trình',
  vocabulary: 'Ôn từ vựng (biên soạn)',
};

const topicLabel = (topic: SkillTopicSummary): string => {
  if (topic.sourceKind !== 'vocabulary') return topic.titleVi;
  const unit = /^bài\s*(\d+):\s*ôn từ vựng hsk\s*\d+\s*\(biên soạn\)$/i.exec(
    topic.titleVi,
  );
  return unit ? `Bài ôn ${Number(unit[1])}` : topic.titleVi;
};

const topicDescription = (topic: SkillTopicSummary): string => {
  const individualCount = topic.questionCount - topic.groupedExerciseCount;
  if (!topic.groupedExerciseCount)
    return `${topic.questionCount} câu luyện tập`;
  const grouped = `${topic.groupedExerciseCount} bài luyện tổng hợp`;
  return individualCount > 0
    ? `${individualCount} câu luyện tập · ${grouped}`
    : `${grouped} · Gồm nhiều mục trong hình`;
};

const topicGroup = (topic: SkillTopicSummary): string =>
  `HSK ${topic.hskLevel} · ${categoryLabels[topic.sourceKind]}`;

export function PracticeTopicPicker({
  onSelectTopic,
  selectedTopic,
  topics,
}: Props) {
  const selected = topics.find((topic) => topic.topicKey === selectedTopic);
  const categoryOrder = { other: 2, textbook: 0, vocabulary: 1 };
  // Keep lesson order within each source group; do not interleave two lesson 1s.
  const groupedTopics = [...topics];
  groupedTopics.sort(
    (left, right) =>
      left.hskLevel - right.hskLevel ||
      categoryOrder[left.sourceKind] - categoryOrder[right.sourceKind],
  );

  return (
    <TopicPickerModal
      description="Số câu cho biết số lượt luyện tập trong bài."
      getTopicDescription={topicDescription}
      getTopicGroup={topicGroup}
      getTopicKey={(topic) => `${topic.hskLevel}:${topic.topicKey}`}
      getTopicLabel={topicLabel}
      isSelected={(topic) => topic.topicKey === selectedTopic}
      modalTitle="Chọn bài luyện"
      onSelectTopic={(topic) => {
        onSelectTopic(topic.topicKey);
      }}
      selectedDescription={
        selected
          ? `${topicGroup(selected)} · ${topicDescription(selected)}`
          : undefined
      }
      selectedLabel={selected ? topicLabel(selected) : 'Chọn bài luyện'}
      skill="NOI"
      title="Chọn bài luyện nói"
      topics={groupedTopics}
    />
  );
}
