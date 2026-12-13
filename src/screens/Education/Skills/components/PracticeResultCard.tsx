import type { ReactNode } from 'react';
import type { ListRenderItem } from 'react-native';

import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import ScreenHeader from '@/components/molecules/ScreenHeader';

import {
  practiceContent,
  PracticePanel,
  PracticeProgress,
} from '../../components/PracticeUI';

type ResultProps<T> = {
  readonly filters?: ReactNode;
  readonly items: readonly T[];
  readonly renderItem: ListRenderItem<T>;
  readonly subtitle: string;
  readonly title: string;
} & SummaryProps;

type SummaryProps = {
  readonly changeLabel?: string;
  readonly completed: number;
  readonly label: string;
  readonly onBackToSetup: () => void;
  readonly onRetake: () => void;
  readonly summary: ReactNode;
  readonly total: number;
};

export function PracticeResultScreen<T extends { id: string }>({
  filters = undefined,
  items,
  onBackToSetup,
  renderItem,
  subtitle,
  title,
  ...card
}: ResultProps<T>) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[layout.flex_1, backgrounds.white]}
    >
      <ScreenHeader
        onBack={onBackToSetup}
        style={{ paddingHorizontal: 14, paddingVertical: 12 }}
        subtitle={subtitle}
        title={title}
        titleColor={colors.inkNavy}
        titleStyle={{ fontSize: 20 }}
      />
      <FlatList
        contentContainerStyle={practiceContent}
        data={items}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <>
            <PracticeResultCard {...card} onBackToSetup={onBackToSetup} />
            {(items.length > 0 || Boolean(filters)) && (
              <Text
                accessibilityRole="header"
                style={[
                  fonts.weight_800,
                  fonts.primaryAction,
                  {
                    fontSize: 20,
                    marginBottom: 13,
                    marginLeft: 6,
                    marginTop: 4,
                  },
                ]}
              >
                Xem lại bài làm
              </Text>
            )}

            {filters}
          </>
        }
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        style={backgrounds.primaryLight}
      />
    </SafeAreaView>
  );
}

export function PracticeWordReview({
  character,
  done,
  index,
  label,
  meaning,
  pinyin,
}: {
  readonly character: string;
  readonly done: boolean;
  readonly index: number;
  readonly label: string;
  readonly meaning: string;
  readonly pinyin: string;
}) {
  const { fonts, layout } = useTheme();
  return (
    <PracticePanel>
      <View style={[layout.row, layout.itemsCenter, { gap: 8 }]}>
        <Text
          style={[
            fonts.inkNavy,
            fonts.weight_700,
            layout.flex_1,
            { fontSize: 18, lineHeight: 26 },
          ]}
        >
          {index}. {character}
        </Text>
        <Text style={[fonts.weight_700, done ? fonts.success : fonts.inkMuted]}>
          {label}
        </Text>
      </View>
      <Text style={[fonts.inkMuted, { fontSize: 15, lineHeight: 22 }]}>
        {[pinyin, meaning].filter(Boolean).join(' · ')}
      </Text>
    </PracticePanel>
  );
}

export function ReviewFilters({
  active,
  count,
  label,
  onChange,
  total,
}: {
  readonly active: boolean;
  readonly count: number;
  readonly label: string;
  readonly onChange: (active: boolean) => void;
  readonly total: number;
}) {
  const { colors, fonts, layout } = useTheme();
  return (
    <View style={[layout.row, { gap: 8, marginBottom: 11 }]}>
      {[`Tất cả (${total})`, `${label} (${count})`].map((name, index) => {
        const selected = active === (index === 1);
        return (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ selected }}
            key={name}
            onPress={() => {
              onChange(index === 1);
            }}
            style={[
              layout.flex_1,
              layout.justifyCenter,
              layout.itemsCenter,
              {
                backgroundColor: selected ? colors.primaryAction : colors.white,
                borderColor: selected
                  ? colors.primaryAction
                  : colors.fieldBorder,
                borderRadius: 22,
                borderWidth: 1,
                minHeight: 44,
                padding: 6,
              },
            ]}
          >
            <Text
              style={[
                fonts.weight_700,
                fonts.alignCenter,
                selected ? fonts.white : fonts.inkNavy,
              ]}
            >
              {name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function PracticeResultCard({
  changeLabel = 'Đổi học liệu',
  completed,
  label,
  onBackToSetup,
  onRetake,
  summary,
  total,
}: SummaryProps) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const action = [
    layout.flex_1,
    layout.row,
    layout.justifyCenter,
    layout.itemsCenter,
    {
      borderRadius: 9,
      gap: 8,
      minHeight: 44,
      paddingHorizontal: 6,
      paddingVertical: 8,
    },
  ];

  return (
    <PracticePanel summary>
      <PracticeProgress
        completed={completed}
        label={label}
        summary
        total={total}
      />
      <View style={{ gap: 6 }}>{summary}</View>
      <View style={[layout.row, { gap: 12, marginTop: 4 }]}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onBackToSetup}
          style={[
            ...action,
            { borderColor: colors.fieldBorder, borderWidth: 1 },
          ]}
        >
          <StudyIcon color={colors.primaryAction} name="swap" size={19} />
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[
              fonts.weight_700,
              fonts.inkNavy,
              { flexShrink: 1, fontSize: 15 },
            ]}
          >
            {changeLabel}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onRetake}
          style={[...action, backgrounds.primaryAction]}
        >
          <StudyIcon color={colors.white} name="redo" size={20} />
          <Text style={[fonts.white, fonts.weight_700, fonts.size_16]}>
            Làm lại
          </Text>
        </TouchableOpacity>
      </View>
    </PracticePanel>
  );
}
