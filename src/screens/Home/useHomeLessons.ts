import type { RecommendedLesson } from '@/services/education/recommendedLessons';

import { useIsFocused } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';

import { getRecommendedLessons } from '@/services/education/recommendedLessons';
import { readLearningDraft } from '@/services/offline/drafts';

const lessonFreshness = 300_000;

export function useHomeLessons(level: number, userId?: number) {
  const focused = useIsFocused();
  const query = useQuery({
    enabled: focused && Boolean(userId),
    queryFn: () => getRecommendedLessons(level),
    queryKey: ['recommended-lessons', level, userId],
    retry: 1,
    staleTime: lessonFreshness,
  });
  const lessons =
    query.data?.flatMap(({ lesson }) => (lesson ? [lesson] : [])) ?? [];
  const nextLesson =
    lessons.find((lesson) => hasDraft(lesson)) ?? lessons.at(0);
  return { nextLesson, query };
}

function hasDraft(lesson: RecommendedLesson) {
  if (lesson.skill === 'SPEAKING') return false;
  const key =
    lesson.skill === 'WRITING'
      ? `writing:${lesson.hskLevel}:${lesson.topic}`
      : `${lesson.skill.toLowerCase()}:${lesson.practiceSetId}`;
  return Object.keys(readLearningDraft(key)).length > 0;
}
