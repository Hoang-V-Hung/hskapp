import type { SkillType } from '../../types';
import type { RecommendedLessonTarget } from '@/services/education/types';

import { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import { skillInfo } from '@/components/molecules/skillInfo';

import { LearningArt } from '../../components/LearningArt';
import {
  LearningBackHeader,
  StudyGradient,
  useStudyLayout,
} from '../../components/LearningUI';
import { HskLevelSelector } from './HskLevelSelector';
import { TopicPickerModal } from './TopicPickerModal';
import { usePracticeOptions } from './usePracticeOptions';

const descriptions = {
  DOC: 'Đọc bài và chọn đáp án đúng.',
  NGHE: 'Nghe audio và luyện tập theo bài.',
  NOI: 'Nghe mẫu và ghi âm để luyện phát âm.',
  VIET: 'Tập viết từ vựng theo chủ đề.',
};

const disabledOpacity = 0.55;

type Props = {
  readonly hskLevel: number;
  readonly onBack: () => void;
  readonly onSelectHsk: (level: number) => void;
  readonly onStart: (target: RecommendedLessonTarget) => void;
  readonly skill: SkillType;
};

export function PracticeSetup({
  hskLevel: savedLevel,
  onSelectHsk,
  skill,
  ...actions
}: Props) {
  // Listening and reading start at HSK 1 on each visit. Topic-based skills remember the level.
  const [localLevel, setLocalLevel] = useState(1);
  const bySet = skill === 'NGHE' || skill === 'DOC';
  const hskLevel = bySet ? localLevel : savedLevel;
  return (
    <PracticeSetupContent
      {...actions}
      hskLevel={hskLevel}
      key={`${skill}:${hskLevel}`}
      onSelectHsk={bySet ? setLocalLevel : onSelectHsk}
      skill={skill}
    />
  );
}

function PracticeSetupContent({
  hskLevel,
  onBack,
  onSelectHsk,
  onStart,
  skill,
}: Props) {
  const { options, select, selected } = usePracticeOptions(skill, hskLevel);
  const disabled = !selected || !!selected.disabled;
  const { backgrounds, colors, fonts, layout } = useTheme();
  const { banner, icon, label } = skillInfo[skill];
  const name = label.toLowerCase();
  const title = `Chọn bài luyện ${name}`;
  const speaking = skill === 'NOI';
  const writing = skill === 'VIET';
  const bySet = !speaking && !writing;
  const { compact, tall } = useStudyLayout();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[layout.flex_1, backgrounds.studyPaper]}
    >
      <LearningBackHeader onBack={onBack} title={`Luyện tập kỹ năng ${name}`} />
      <ScrollView
        contentContainerStyle={{
          alignSelf: 'center',
          flexGrow: 1,
          maxWidth: 560,
          paddingBottom: 30,
          paddingHorizontal: 12,
          width: '100%',
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            backgrounds.studyDeep,
            { borderRadius: 15, overflow: 'hidden' },
          ]}
        >
          <StudyGradient banner />
          <LearningArt
            art={banner}
            style={{
              bottom: skill === 'DOC' || skill === 'VIET' ? '6%' : 0,
              maxWidth: 194,
              position: 'absolute',
              right: 0,
              width: '50%',
            }}
          />
          <View
            style={[
              {
                gap: 7,
                marginLeft: '5%',
                minHeight: 124,
                paddingBottom: 22,
                paddingTop: 15,
                width: '53%',
              },
              tall && { minHeight: 138, paddingTop: 22 },
            ]}
          >
            <Text
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              numberOfLines={1}
              style={[
                fonts.white,
                fonts.weight_900,
                {
                  fontSize: 25,
                  includeFontPadding: false,
                  letterSpacing: -0.55,
                },
                compact && { fontSize: 21 },
              ]}
            >
              Kỹ năng {name}
            </Text>
            <Text
              lineBreakStrategyIOS="standard"
              style={[
                fonts.white,
                { fontSize: 14, lineHeight: 19, width: '85%' },
              ]}
              textBreakStrategy="balanced"
            >
              {descriptions[skill]}
            </Text>
          </View>
        </View>
        <HskLevelSelector onSelectHsk={onSelectHsk} selectedHsk={hskLevel} />
        <TopicPickerModal
          description={
            bySet
              ? 'Chọn một bộ bài luyện và làm các câu hỏi trong bộ đó.'
              : speaking
                ? 'Số câu cho biết số lượt luyện tập trong bài.'
                : undefined
          }
          emptyMessage={
            bySet ? `Chưa có bộ luyện ${name} cho cấp HSK này.` : undefined
          }
          getTopicDescription={
            writing ? undefined : (option) => option.description
          }
          getTopicGroup={(option) => option.group ?? ''}
          getTopicKey={({ target }) => target.practiceSetId ?? target.topic}
          getTopicLabel={(option) => option.pickerLabel ?? option.label}
          isSelected={(option) => option === selected}
          modalTitle={speaking ? 'Chọn bài luyện' : title}
          onSelectTopic={select}
          selectedDescription={
            speaking && selected
              ? `${selected.group} · ${selected.description}`
              : selected?.description
          }
          selectedLabel={
            selected?.label ??
            (speaking ? 'Chọn bài luyện' : writing ? 'Chọn chủ đề' : title)
          }
          skill={skill}
          title={title}
          topics={options}
        />
        <View style={{ flex: 1, minHeight: 28 }} />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={() => {
            if (!disabled) onStart(selected.target);
          }}
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyCenter,
            backgrounds.studyBlue,
            {
              borderRadius: 13,
              gap: 10,
              minHeight: 50,
              opacity: disabled ? disabledOpacity : 1,
              overflow: 'hidden',
              paddingVertical: 12,
            },
          ]}
        >
          <StudyGradient />
          <StudyIcon color={colors.white} name={icon} size={22} />
          <Text style={[fonts.white, fonts.weight_800, { fontSize: 18 }]}>
            Bắt đầu luyện {name}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
