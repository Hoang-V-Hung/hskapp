import type { SkillType } from '../../types';
import type {
  RecommendedLessonTarget,
  SkillPracticeSetSummary,
  SkillTopicSummary,
} from '@/services/education/types';

import { useEffect, useState } from 'react';

import { educationApi } from '@/services/education/api';
import { toBackendSkill } from '@/services/education/transformers';
import { AppAlert } from '@/services/feedback/appAlert';
import { vocabularyApi } from '@/services/vocabulary/api';

type PracticeOption = {
  description: string;
  disabled?: boolean;
  group?: string;
  groupOrder?: number;
  label: string;
  pickerLabel?: string;
  target: RecommendedLessonTarget;
};

const categoryLabels = {
  other: 'Bài luyện khác',
  textbook: 'Sách bài tập',
  vocabulary: 'Ôn từ vựng (biên soạn)',
};

const topicLabel = (topic: SkillTopicSummary): string => {
  if (topic.sourceKind !== 'vocabulary') return topic.titleVi;
  const unit = /^bài\s*(\d+):\s*ôn từ vựng hsk\s*\d+\s*\(biên soạn\)$/i.exec(
    topic.titleVi,
  );
  return unit ? `Bài ôn ${Number(unit[1])}` : topic.titleVi;
};

const topicDescription = (
  topic: SkillPracticeSetSummary | SkillTopicSummary,
): string => {
  const individualCount = topic.questionCount - topic.groupedExerciseCount;
  if (
    ('skill' in topic && topic.skill === 'LISTENING') ||
    !topic.groupedExerciseCount
  )
    return `${topic.questionCount} câu luyện tập`;
  const grouped = `${topic.groupedExerciseCount} bài luyện tổng hợp`;
  return individualCount > 0
    ? `${individualCount} câu luyện tập · ${grouped}`
    : `${grouped} · Gồm nhiều mục trong hình`;
};

const categoryOrder = { other: 2, textbook: 0, vocabulary: 1 };

export function usePracticeOptions(skill: SkillType, hskLevel: number) {
  const [options, setOptions] = useState<PracticeOption[]>([]);
  const [selected, setSelected] = useState<PracticeOption>();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const load = async () => {
      try {
        const items = await loadOptions(skill, hskLevel, signal);
        if (signal.aborted) return;
        // Select the first API item before grouping speaking lessons for display.
        setSelected(items[0]);
        if (skill === 'NOI')
          items.sort((a, b) => (a.groupOrder ?? 0) - (b.groupOrder ?? 0));
        setOptions(items);
      } catch (error) {
        if (signal.aborted) return;
        if (skill === 'VIET') {
          AppAlert.error(
            'Không thể tải chủ đề',
            'Vui lòng kiểm tra kết nối và mở lại bài luyện.',
          );
        } else {
          console.warn('Failed to fetch practice options', error);
        }
      }
    };
    void load();
    return () => {
      controller.abort();
    };
  }, [skill, hskLevel]);

  return { options, select: setSelected, selected };
}

async function loadOptions(
  appSkill: SkillType,
  hskLevel: number,
  signal: AbortSignal,
): Promise<PracticeOption[]> {
  const skill = toBackendSkill(appSkill);
  if (skill === 'WRITING') {
    const topics = await vocabularyApi.getTopicsForWriting(hskLevel, signal);
    return topics.map(({ id, title, wordCount }) => ({
      description: `${wordCount} từ luyện viết`,
      label: title,
      pickerLabel: `${title} (${wordCount} từ)`,
      target: { hskLevel, skill, topic: id },
    }));
  }

  if (skill === 'SPEAKING') {
    const topics = await educationApi.getTopicsForSkill(
      skill,
      hskLevel,
      signal,
    );
    return topics
      .filter((topic) => topic.hskLevel === hskLevel)
      .map((topic) => ({
        description: topicDescription(topic),
        group: `HSK ${hskLevel} · ${topic.sourceKind === 'textbook' ? 'Bài theo giáo trình' : categoryLabels[topic.sourceKind]}`,
        groupOrder: categoryOrder[topic.sourceKind],
        label: topicLabel(topic),
        target: { hskLevel, skill, topic: topic.topicKey },
      }));
  }

  const sets = await educationApi.getPracticeSetSummaries(
    skill,
    hskLevel,
    signal,
  );
  return sets
    .filter((set) => set.hskLevel === hskLevel && set.skill === skill)
    .map((set) => ({
      description: topicDescription(set),
      disabled: !set.questionCount,
      group: `HSK ${hskLevel} · ${categoryLabels[set.sourceKind]}`,
      label: set.title,
      target: { hskLevel, practiceSetId: set.id, skill, topic: set.topic },
    }));
}
