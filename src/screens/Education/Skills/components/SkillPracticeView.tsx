import type { SkillType } from '../../types';

import { View } from 'react-native';

import { SectionTitle, useStudyLayout } from '../../components/LearningUI';
import { SkillBoxCard } from './SkillBoxCard';

const rows = [
  ['NGHE', 'NOI'],
  ['DOC', 'VIET'],
] as const;
const grid = {
  gap: 10,
  maxRatio: 1.06,
  maxWidth: 540,
  minRatio: 0.81,
  tallGap: 15,
};

type Props = {
  readonly onSelectSkill: (skill: SkillType) => void;
  readonly selectedSkill: SkillType;
};

export function SkillPracticeView({ onSelectSkill, selectedSkill }: Props) {
  const { tall, width } = useStudyLayout();
  const columns = rows[0].length;
  const cardWidth =
    (Math.min(width, grid.maxWidth) - (columns + 1) * grid.gap) / columns;
  return (
    <View style={{ flexGrow: 1, paddingHorizontal: grid.gap }}>
      <SectionTitle title="Chọn kỹ năng" />
      <View
        style={{
          flexGrow: 1,
          gap: tall ? grid.tallGap : grid.gap,
          paddingTop: tall ? 6 : 0,
        }}
      >
        {rows.map((row) => (
          <View
            key={row[0]}
            style={{
              flexDirection: 'row',
              flexGrow: 1,
              gap: grid.gap,
              maxHeight: cardWidth * grid.maxRatio,
              minHeight: cardWidth * grid.minRatio,
            }}
          >
            {row.map((skill) => (
              <SkillBoxCard
                isSelected={selectedSkill === skill}
                key={skill}
                onPress={() => {
                  onSelectSkill(skill);
                }}
                skillId={skill}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
