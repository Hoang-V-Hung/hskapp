import type { SpeakingPracticeResult } from '../../types';

import { Text } from 'react-native';

import { useTheme } from '@/theme';

import {
  PracticeResultScreen,
  PracticeWordReview,
} from '../components/PracticeResultCard';
type Props = {
  readonly onBackToSetup: () => void;
  readonly onRetake: () => void;
  readonly result: SpeakingPracticeResult;
};
export function SpeakingPracticeResultView({
  onBackToSetup,
  onRetake,
  result,
}: Props) {
  const { fonts } = useTheme();
  return (
    <PracticeResultScreen
      completed={result.recordedCount}
      items={result.review ?? []}
      label="câu đã ghi âm"
      onBackToSetup={onBackToSetup}
      onRetake={onRetake}
      renderItem={({ index, item }) => (
        <PracticeWordReview
          character={item.character}
          done={item.score !== undefined}
          index={index + 1}
          label={
            item.score === undefined
              ? item.recorded
                ? 'Chưa chấm được'
                : 'Chưa ghi âm'
              : `${item.score}/100`
          }
          meaning={item.meaning}
          pinyin={item.pinyin}
        />
      )}
      subtitle="Luyện tập kỹ năng nói"
      summary={
        <>
          <Text style={[fonts.primaryAction, fonts.weight_700, fonts.size_16]}>
            {result.score !== null && result.gradedCount > 0
              ? `Điểm trung bình ${result.score}/100`
              : 'Chưa có điểm phát âm'}
          </Text>
          <Text style={[fonts.inkMuted, { fontSize: 15, lineHeight: 22 }]}>
            Đã chấm {result.gradedCount}/{result.totalCount} câu.{' '}
            {result.gradedCount > 0
              ? 'Chỉ các câu chấm thành công được tính vào điểm trung bình.'
              : 'Hãy luyện lại để nhận điểm phát âm.'}
          </Text>
        </>
      }
      title="Kết quả luyện nói"
      total={result.totalCount}
    />
  );
}
