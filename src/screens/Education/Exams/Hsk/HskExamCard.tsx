import type { ExamResult, HskExam } from '../../types';

import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

import {
  formatExamPrice,
  hasExamPrice,
  payosEnabled,
} from '@/services/exams/purchases';

import { LearningArt } from '../../components/LearningArt';
import { StudyGradient, useStudyLayout } from '../../components/LearningUI';

const sampleStyle = {
  arrow: 17,
  badgePadding: 9,
  buttonHeight: 33,
  buttonPadding: 22,
  buttonRadius: 24,
  buttonText: 16,
  icon: 15,
  space: 9,
  text: 13,
};
const rowStyle = {
  actionWidth: 94,
  arrow: 14,
  badgePadding: 6,
  buttonHeight: 29,
  buttonPadding: 7,
  buttonRadius: 9,
  buttonText: 13,
  compactActionWidth: 84,
  icon: 13,
  maxInlineScale: 1.2,
  minInlineWidth: 310,
  space: 6,
  text: 12,
};

type Props = {
  readonly featured?: boolean;
  readonly item: HskExam;
  readonly onHistoryPress?: () => void;
  readonly onPress: () => void;
  readonly order?: 'checking' | 'paid' | 'pending';
  readonly ordinal: number;
  readonly result?: ExamResult;
};

export function HskExamCard({
  featured = false,
  item,
  onHistoryPress = undefined,
  onPress,
  order = undefined,
  ordinal,
  result = undefined,
}: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const { compact, fontScale, width } = useStudyLayout();
  const actionsBelow =
    fontScale > rowStyle.maxInlineScale ||
    width / fontScale < rowStyle.minInlineWidth;
  const sizes = featured ? sampleStyle : rowStyle;
  const number = String(ordinal).padStart(2, '0');
  const { action, note, price, showArrow = true } = examAction(item, order);
  const title = /đề mẫu/i.test(item.name)
    ? 'Đề mẫu'
    : /^hsk\s*\d+\s*·\s*đề h\d+\s*·/i.test(item.name)
      ? `Đề thi ${number}`
      : item.name;
  const badge =
    price && !featured ? (
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[
          fonts.weight_800,
          fonts.warningText,
          fonts.alignCenter,
          {
            fontSize: 14,
            fontVariant: ['tabular-nums'],
            includeFontPadding: false,
            lineHeight: 20,
            maxWidth: '100%',
          },
        ]}
      >
        {price}
      </Text>
    ) : note || price ? (
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          item.access?.canAttempt
            ? featured
              ? backgrounds.accentGreen
              : backgrounds.greenTint
            : backgrounds.orangeLight,
          {
            alignSelf: 'center',
            borderRadius: 12,
            gap: 2,
            maxWidth: '100%',
            paddingHorizontal: sizes.badgePadding,
            paddingVertical: 3,
          },
        ]}
      >
        {item.access?.isPurchased && item.access.canAttempt ? (
          <StudyIcon color={colors.success} name="check" size={12} />
        ) : undefined}
        <Text
          style={[
            fonts.weight_700,
            item.access?.canAttempt ? fonts.inkNavy : fonts.warningText,
            fonts.alignCenter,
            { flexShrink: 1, fontSize: 12, includeFontPadding: false },
          ]}
        >
          {note ?? price}
        </Text>
      </View>
    ) : undefined;
  const button = (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        layout.justifyCenter,
        featured ? backgrounds.white : backgrounds.violetLight,
        {
          alignSelf: featured ? 'flex-start' : 'stretch',
          borderRadius: sizes.buttonRadius,
          gap: 4,
          minHeight: sizes.buttonHeight,
          paddingHorizontal: sizes.buttonPadding,
        },
      ]}
    >
      <Text
        style={[
          fonts.weight_800,
          fonts.alignCenter,
          featured ? fonts.inkNavy : fonts.studyDeep,
          { flexShrink: 1, fontSize: sizes.buttonText },
        ]}
      >
        {action}
      </Text>
      {showArrow ? (
        <StudyIcon
          color={featured ? colors.inkNavy : colors.studyBlue}
          name="arrow"
          size={sizes.arrow}
        />
      ) : undefined}
    </View>
  );
  return (
    <View style={featured ? undefined : { marginBottom: 9 }}>
      <TouchableOpacity
        accessibilityLabel={[item.name, note ?? price, action]
          .filter(Boolean)
          .join(', ')}
        accessibilityRole="button"
        activeOpacity={0.87}
        onPress={onPress}
        style={
          featured
            ? [backgrounds.studyDeep, { borderRadius: 16, overflow: 'hidden' }]
            : [
                layout.row,
                layout.itemsCenter,
                actionsBelow && layout.wrap,
                backgrounds.white,
                {
                  borderColor: result ? colors.greenBorder : colors.panelBorder,
                  borderRadius: 12,
                  borderWidth: 1,
                  elevation: 1,
                  gap: 8,
                  minHeight: 54,
                  paddingHorizontal: 8,
                  paddingVertical: 6,
                  shadowColor: colors.inkNavy,
                  shadowOffset: { height: 2, width: 0 },
                  shadowOpacity: 0.05,
                  shadowRadius: 4,
                },
              ]
        }
      >
        {featured ? (
          <>
            <StudyGradient
              end={colors.studyDeep}
              start={colors.studyGlow}
              waves
            />
            <LearningArt
              art="exam"
              style={{
                bottom: 0,
                maxWidth: 194,
                position: 'absolute',
                right: '2%',
                width: '40%',
              }}
            />
            <View
              style={{
                gap: 6,
                justifyContent: 'center',
                minHeight: 126,
                paddingLeft: '5%',
                paddingVertical: 14,
                width: '61%',
              }}
            >
              <View
                style={[
                  layout.row,
                  layout.wrap,
                  layout.itemsCenter,
                  { columnGap: 8, rowGap: 4 },
                ]}
              >
                <Text
                  style={[
                    fonts.white,
                    fonts.weight_900,
                    {
                      fontSize: 26,
                      includeFontPadding: false,
                      letterSpacing: -0.5,
                    },
                    compact && { fontSize: 21 },
                  ]}
                >
                  {title}
                </Text>
                {badge}
              </View>
              <ExamDetails featured item={item} />
              <View style={{ marginTop: 6 }}>{button}</View>
            </View>
          </>
        ) : (
          <>
            <View
              style={[
                layout.justifyCenter,
                layout.itemsCenter,
                backgrounds.violetLight,
                { borderRadius: 9, height: 35, width: 37 },
              ]}
            >
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[fonts.weight_900, fonts.inkNavy, { fontSize: 18 }]}
              >
                {number}
              </Text>
            </View>
            <View style={[layout.flex_1, { gap: 6, minWidth: 0 }]}>
              <Text
                numberOfLines={2}
                style={[
                  fonts.inkNavy,
                  fonts.weight_900,
                  {
                    fontSize: 16,
                    includeFontPadding: false,
                    letterSpacing: -0.3,
                  },
                  compact && { fontSize: 14 },
                ]}
              >
                {title}
              </Text>
              <ExamDetails item={item} />
            </View>
            <View
              style={[
                layout.justifyCenter,
                {
                  gap: 4,
                  width: compact
                    ? rowStyle.compactActionWidth
                    : rowStyle.actionWidth,
                },
                actionsBelow && [
                  layout.row,
                  layout.wrap,
                  layout.itemsCenter,
                  layout.justifyBetween,
                  { width: '100%' },
                ],
              ]}
            >
              {badge}
              {button}
            </View>
          </>
        )}
      </TouchableOpacity>
      {result ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onHistoryPress}
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyBetween,
            backgrounds.greenTint,
            {
              borderRadius: 10,
              marginTop: 4,
              minHeight: 40,
              paddingHorizontal: 12,
            },
          ]}
        >
          <Text style={[fonts.weight_700, fonts.success]}>Lịch sử</Text>
          <Text style={[fonts.weight_800, fonts.success]}>
            {result.score === null ? 'Chưa chấm tự động' : `${result.score}%`}
          </Text>
        </TouchableOpacity>
      ) : undefined}
    </View>
  );
}

function examAction(item: HskExam, order: Props['order']) {
  if (!item.totalQuestions)
    return { action: 'Chi tiết', note: 'Chưa có câu hỏi' };
  if (item.unsupportedSkills?.length)
    return { action: 'Chi tiết', note: 'Chưa hỗ trợ trên app' };
  if (item.access?.canAttempt) {
    return {
      action: 'Làm bài',
      note: item.access.isFree
        ? 'Miễn phí'
        : item.access.isPurchased
          ? 'Đã mua'
          : item.access.hasCompanionAccess
            ? 'Vé Bạch Hổ'
            : '',
      showArrow: false,
    };
  }
  if (order)
    return {
      action: 'Kiểm tra',
      note: order === 'pending' ? 'Đơn đang chờ' : 'Đang xác nhận',
    };
  if (hasExamPrice(item.access))
    return payosEnabled
      ? {
          action: 'Mua đề',
          price: formatExamPrice(item.access.price),
          showArrow: false,
        }
      : { action: 'Chi tiết', note: 'Đề đã khóa' };
  return { action: 'Kiểm tra', note: 'Kiểm tra quyền' };
}

function ExamDetails({ featured, item }: Pick<Props, 'featured' | 'item'>) {
  const { colors, fonts, layout } = useTheme();
  const text = featured ? colors.white : colors.inkMuted;
  const time = featured ? colors.white : colors.streakRed;
  const { compact } = useStudyLayout();
  const sizes = featured ? sampleStyle : rowStyle;
  const size = sizes.icon;
  const info = { fontSize: sizes.text, includeFontPadding: false };
  return (
    <View
      style={[
        layout.row,
        layout.wrap,
        layout.itemsCenter,
        { gap: compact ? 4 : sizes.space },
      ]}
    >
      <View style={[layout.row, layout.itemsCenter, { gap: 4 }]}>
        <StudyIcon color={text} name="document" size={size} />
        <Text style={[fonts.weight_500, info, { color: text }]}>
          {item.totalQuestions ?? 0} {compact ? 'câu' : 'câu hỏi'}
        </Text>
      </View>
      <View
        style={{
          backgroundColor: featured ? colors.white : colors.fieldBorder,
          height: 11,
          width: 1,
        }}
      />
      <View style={[layout.row, layout.itemsCenter, { gap: 4 }]}>
        <StudyIcon color={time} name="clock" size={size} />
        <Text style={[fonts.weight_500, info, { color: time }]}>
          {item.timeLimit} phút
        </Text>
      </View>
    </View>
  );
}
