import type { WritingPracticeWord } from './useWritingWords';

import { useState } from 'react';
import { Text } from 'react-native';

import { useTheme } from '@/theme';

import {
  PracticeResultScreen,
  PracticeWordReview,
  ReviewFilters,
} from '../components/PracticeResultCard';
export type WritingSubmission = {
  readonly answeredCount: number;
  readonly durationInSeconds: number;
  readonly statuses: Record<string, string>;
  readonly totalCount: number;
  readonly words: WritingPracticeWord[];
};
type Props = Omit<WritingSubmission, 'durationInSeconds'> & {
  readonly onBackToSetup: () => void;
  readonly onRetake: () => void;
};
export function WritingPracticeResultView({
  answeredCount,
  onBackToSetup,
  onRetake,
  statuses,
  totalCount,
  words,
}: Props) {
  const { fonts } = useTheme();
  const [unfinished, setUnfinished] = useState(false);
  const items = words.map((word, index) => ({
    ...word,
    done: statuses[word.id] === 'done',
    index: index + 1,
  }));
  const pending = items.filter((item) => !item.done);
  const percent = 100;
  return (
    <PracticeResultScreen
      completed={answeredCount}
      filters={
        pending.length > 0 ? (
          <ReviewFilters
            active={unfinished}
            count={pending.length}
            label="Chưa viết"
            onChange={setUnfinished}
            total={totalCount}
          />
        ) : undefined
      }
      items={unfinished ? pending : items}
      label="từ đã viết"
      onBackToSetup={onBackToSetup}
      onRetake={onRetake}
      renderItem={({ item }) => (
        <PracticeWordReview
          character={item.character}
          done={item.done}
          index={item.index}
          label={item.done ? 'Đã viết' : 'Chưa viết'}
          meaning={item.meaning}
          pinyin={item.pinyin}
        />
      )}
      subtitle="Luyện tập kỹ năng viết"
      summary={
        <>
          <Text style={[fonts.primaryAction, fonts.weight_700, fonts.size_16]}>
            Hoàn thành{' '}
            {totalCount
              ? Math.round((answeredCount / totalCount) * percent)
              : 0}
            % bài luyện
          </Text>
          <Text style={[fonts.inkMuted, { fontSize: 15, lineHeight: 22 }]}>
            {pending.length > 0
              ? `Còn ${pending.length} từ chưa viết. Bạn có thể lọc các từ này để ôn lại.`
              : 'Bạn đã viết xong tất cả các từ trong bài.'}
          </Text>
        </>
      }
      title="Kết quả luyện viết"
      total={totalCount}
    />
  );
}
