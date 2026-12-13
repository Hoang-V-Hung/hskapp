import type { LessonRecommendation } from '@/services/education/recommendedLessons';
import type { RecommendedLessonTarget } from '@/services/education/types';
import type { UseQueryResult } from '@tanstack/react-query';

import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { RECOMMENDED_SKILLS } from '@/services/education/recommendedLessons';

import { HomeIcon } from '../HomeIcon';
import { HomeSection } from '../HomeSection';

type RecommendedLessonsCardProps = {
  readonly level: number;
  readonly onOpenLesson: (lesson: RecommendedLessonTarget) => void;
  readonly onSeeAll: () => void;
  readonly query: UseQueryResult<LessonRecommendation[]>;
};

const skills = {
  LISTENING: { icon: 'headphones', label: 'Nghe' },
  READING: { icon: 'book', label: 'Đọc' },
  SPEAKING: { icon: 'mic', label: 'Nói' },
  WRITING: { icon: 'pen', label: 'Viết' },
} as const;

export function RecommendedLessonsCard({
  level,
  onOpenLesson,
  onSeeAll,
  query,
}: RecommendedLessonsCardProps) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <HomeSection
      actionLabel="Xem tất cả bài luyện kỹ năng"
      icon="book"
      onPress={onSeeAll}
      title="Bài học đề xuất"
    >
      <View style={[layout.row, layout.wrap, { gap: 9 }]}>
        {RECOMMENDED_SKILLS.map((skill) => {
          const { icon, label } = skills[skill];
          const item = query.data?.find((result) => result.skill === skill);
          const lesson = item?.lesson;
          const failed = query.isError || (item?.failed ?? false);
          const loading = query.isPending && !failed;
          const disabled = loading || (failed && query.isFetching);
          const title =
            lesson?.title ??
            (failed
              ? 'Chưa tải được bài luyện'
              : loading
                ? 'Đang tìm bài…'
                : 'Chưa có bài phù hợp');
          const details = lesson
            ? `${lesson.count} ${lesson.unit}${lesson.authored ? ' · Biên soạn' : ' luyện tập'}`
            : `Trình độ HSK ${level}`;
          const action = lesson
            ? 'Luyện ngay'
            : failed
              ? 'Thử tải lại'
              : loading
                ? 'Đang tải…'
                : 'Chọn bài khác';
          return (
            <TouchableOpacity
              accessibilityLabel={`${label}, HSK ${level}. ${title}. ${details}. ${action}`}
              accessibilityRole="button"
              accessibilityState={{ disabled }}
              activeOpacity={0.8}
              disabled={disabled}
              key={skill}
              onPress={() => {
                if (lesson) onOpenLesson(lesson);
                else if (failed) void query.refetch();
                else onSeeAll();
              }}
              style={[
                backgrounds.blueTint,
                {
                  borderColor: colors.blueBorder,
                  borderRadius: 13,
                  borderWidth: 1,
                  flexBasis: '45%',
                  flexGrow: 1,
                  minWidth: 0,
                  padding: 10,
                },
              ]}
            >
              <View style={[layout.row, layout.itemsCenter, { gap: 4 }]}>
                <HomeIcon name={icon} size={21} />
                <Text
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  numberOfLines={1}
                  style={[
                    fonts.primaryAction,
                    fonts.weight_800,
                    layout.flex_1,
                    { fontSize: 16 },
                  ]}
                >
                  {label}
                </Text>
                <Text
                  style={[
                    fonts.dialogText,
                    fonts.weight_500,
                    {
                      borderColor: colors.blueBorder,
                      borderRadius: 12,
                      borderWidth: 1,
                      fontSize: 12,
                      paddingHorizontal: 4,
                      paddingVertical: 2,
                    },
                  ]}
                >
                  HSK {level}
                </Text>
              </View>
              <Text
                numberOfLines={2}
                style={[
                  fonts.inkNavy,
                  fonts.weight_700,
                  { fontSize: 14, lineHeight: 19, marginTop: 6 },
                ]}
              >
                {title}
              </Text>
              <Text
                style={[
                  fonts.inkMuted,
                  {
                    fontSize: 13,
                    lineHeight: 17,
                    marginBottom: 8,
                    marginTop: 3,
                  },
                ]}
              >
                {details}
              </Text>
              <View
                style={[
                  layout.row,
                  layout.itemsCenter,
                  layout.justifyCenter,
                  backgrounds.blueAccent,
                  {
                    borderRadius: 12,
                    gap: 6,
                    marginTop: 'auto',
                    minHeight: 29,
                    paddingHorizontal: 4,
                  },
                ]}
              >
                <Text
                  style={[
                    fonts.white,
                    fonts.weight_700,
                    fonts.alignCenter,
                    { flexShrink: 1, fontSize: 13 },
                  ]}
                >
                  {action}
                </Text>
                {!loading && (
                  <HomeIcon color={colors.white} name="arrow" size={15} />
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </HomeSection>
  );
}
