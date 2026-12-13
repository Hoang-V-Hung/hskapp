import { Text, View } from 'react-native';

import { useStudyLayout } from '@/hooks/useStudyLayout';
import { useTheme } from '@/theme';

import type { StudyIconName } from '@/components/atoms/StudyIcon';
import { StudyIcon } from '@/components/atoms/StudyIcon';

import { Laurel, PanelTint } from './GameArt';
import { GameScreen, GameTitle } from './GameUI';
import { GraduationCap, RulesBackdrop, RulesTrophy } from './RulesArt';

const rules = [
  {
    color: 'primary',
    detail: 'Hai người cùng trình độ HSK luân phiên trả lời, mỗi người 5 câu.',
    icon: 'list',
    tint: 'blueTint',
    title: 'Tối đa 10 câu mỗi trận',
  },
  {
    color: 'amber',
    detail: 'Hết giờ không trả lời sẽ mất câu, chuyển lượt cho đối thủ.',
    icon: 'stopwatch',
    tint: 'orangeLight',
    title: '10 giây mỗi lượt',
  },
  {
    color: 'activityGreen',
    detail: '100 điểm nền + tối đa 50 điểm tốc độ. Chuỗi đúng lên tới x3.',
    icon: 'bolt',
    tint: 'studySeafoam',
    title: 'Tính điểm',
  },
  {
    color: 'red500',
    detail: 'Điểm và kết quả do máy chủ xác nhận.',
    icon: 'server',
    tint: 'redTint',
    title: 'Kết quả từ máy chủ',
  },
] as const;

const awards = [
  {
    base: 30,
    color: 'rankGold',
    icon: 'trophy',
    label: 'Thắng',
    tint: 'orangeLight',
  },
  {
    base: 15,
    color: 'primary',
    icon: 'handshake',
    label: 'Hòa',
    tint: 'blueTint',
  },
  { base: 5, color: 'red500', icon: 'close', label: 'Thua', tint: 'redTint' },
] as const;

export function GameRules({
  level,
  onBack,
}: {
  readonly level: number;
  readonly onBack: () => void;
}) {
  const { compact } = useStudyLayout();
  const { colors, fonts, layout } = useTheme();
  return (
    <GameScreen>
      <GameTitle
        illustration="rules"
        onBack={onBack}
        title="Thông tin luật chơi"
      />
      <View style={{ gap: 10, paddingHorizontal: 12 }}>
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            { marginBottom: 1, marginTop: 4, minHeight: 78 },
          ]}
        >
          <View
            style={[
              layout.absolute,
              layout.fullWidth,
              { borderRadius: 16, height: '100%', overflow: 'hidden' },
            ]}
          >
            <RulesBackdrop />
          </View>
          <View
            style={[
              layout.itemsCenter,
              { gap: 6, paddingLeft: 8, paddingVertical: 9, width: '59%' },
            ]}
          >
            <Text
              accessibilityRole="header"
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[
                fonts.inkNavy,
                fonts.weight_900,
                { fontSize: 22, letterSpacing: -0.5, maxWidth: '100%' },
              ]}
            >
              Chế độ thi đấu
            </Text>
            <View
              style={[
                layout.row,
                layout.itemsCenter,
                layout.justifyCenter,
                { gap: 3, maxWidth: '100%' },
              ]}
            >
              <Laurel small />
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={[
                  fonts.inkNavy,
                  fonts.weight_600,
                  { flexShrink: 1, fontSize: 13 },
                  compact && { fontSize: 11 },
                ]}
              >
                1 vs 1 · Cùng trình độ HSK
              </Text>
              <Laurel right small />
            </View>
          </View>
          <View
            style={{ height: 78, marginBottom: -4, marginTop: 4, width: '35%' }}
          >
            <RulesTrophy />
          </View>
        </View>

        {rules.map((rule) => (
          <View
            key={rule.icon}
            style={[
              layout.row,
              layout.itemsCenter,
              {
                borderColor: colors.panelBorder,
                borderRadius: 15,
                borderWidth: 1,
                gap: 14,
                paddingHorizontal: 12,
                paddingVertical: 8,
              },
              compact && { gap: 9, paddingHorizontal: 9 },
            ]}
          >
            <View
              style={[
                layout.itemsCenter,
                layout.justifyCenter,
                {
                  backgroundColor: colors[rule.tint],
                  borderRadius: 13,
                  height: 48,
                  width: 48,
                },
                compact && { height: 40, width: 38 },
              ]}
            >
              <StudyIcon
                color={colors[rule.color]}
                name={rule.icon}
                size={29}
              />
            </View>
            <View
              style={{
                backgroundColor: colors[rule.color],
                height: 36,
                opacity: 0.32,
                width: 1,
              }}
            />
            <View style={[layout.flex_1, { gap: 2 }]}>
              <Text
                style={[
                  fonts.inkNavy,
                  fonts.weight_800,
                  { fontSize: 17, letterSpacing: -0.25 },
                  compact && fonts.size_16,
                ]}
              >
                {rule.title}
              </Text>
              <Text
                style={[
                  fonts.inkMuted,
                  { fontSize: 14, lineHeight: 18 },
                  compact && { fontSize: 13 },
                ]}
              >
                {rule.detail}
              </Text>
            </View>
          </View>
        ))}
        <RewardPanel level={level} />
      </View>
    </GameScreen>
  );
}

const bonusPerLevel = 0.25;
const largeTextScale = 1.2;

function RewardPanel({ level }: { readonly level: number }) {
  const { compact, fontScale } = useStudyLayout();
  const stacked = fontScale >= largeTextScale;
  const { backgrounds, colors, fonts, layout } = useTheme();
  // Preview the same level bonus and rounding as pkExperienceMultiplier on the server.
  const multiplier = 1 + (level - 1) * bonusPerLevel;
  return (
    <View style={{ marginTop: 6 }}>
      <View
        style={[
          layout.absolute,
          layout.fullWidth,
          { borderRadius: 15, height: 62, overflow: 'hidden' },
        ]}
      >
        <RulesBackdrop />
      </View>
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          { gap: 10, minHeight: 39, paddingHorizontal: 8 },
        ]}
      >
        <View style={{ marginBottom: -2, marginTop: -7 }}>
          <GraduationCap />
        </View>
        <Text
          accessibilityRole="header"
          style={[
            fonts.inkNavy,
            fonts.weight_900,
            { flexShrink: 1, fontSize: 19 },
          ]}
        >
          Thưởng EXP
        </Text>
        {level > 1 ? (
          <Text style={[fonts.primaryAction, fonts.weight_700]}>
            HSK {level}
          </Text>
        ) : undefined}
      </View>
      <View
        style={[
          backgrounds.white,
          {
            borderColor: colors.blueBorder,
            borderRadius: 15,
            borderWidth: 1,
            gap: 10,
            overflow: 'hidden',
            padding: 9,
          },
          compact && { padding: 6 },
        ]}
      >
        <PanelTint />
        <View style={[layout.row, { gap: 6 }]}>
          {awards.map((award) => (
            <View
              key={award.label}
              style={[
                !stacked && layout.row,
                layout.flex_1,
                layout.justifyCenter,
                layout.itemsCenter,
                {
                  backgroundColor: colors[award.tint],
                  borderRadius: 12,
                  gap: 4,
                  minHeight: 52,
                  paddingHorizontal: 3,
                  paddingVertical: 6,
                },
              ]}
            >
              <AwardIcon
                color={colors[award.color]}
                compact={compact}
                icon={award.icon}
              />
              <View
                style={[
                  { flexShrink: 1, gap: 1, maxWidth: '100%' },
                  stacked && layout.itemsCenter,
                ]}
              >
                <Text
                  style={[
                    fonts.inkNavy,
                    fonts.weight_500,
                    { fontSize: 14 },
                    compact && fonts.size_12,
                  ]}
                >
                  {award.label}
                </Text>
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={[
                    fonts.weight_900,
                    { maxWidth: '100%' },
                    { color: colors[award.color], fontSize: 16 },
                    compact && { fontSize: 14 },
                  ]}
                >
                  +{Math.round(award.base * multiplier)} EXP
                </Text>
              </View>
            </View>
          ))}
        </View>
        <View
          style={[
            layout.row,
            { gap: 7, paddingBottom: 2, paddingHorizontal: 4 },
          ]}
        >
          <View
            style={[
              layout.itemsCenter,
              layout.justifyCenter,
              backgrounds.primary,
              { borderRadius: 10, height: 20, marginTop: 2, width: 20 },
            ]}
          >
            <Text
              style={[
                fonts.white,
                fonts.weight_900,
                fonts.size_16,
                { lineHeight: 20 },
              ]}
            >
              i
            </Text>
          </View>
          <Text
            style={[
              layout.flex_1,
              fonts.inkNavy,
              { fontSize: 13, lineHeight: 17 },
            ]}
          >
            Trả lời hợp lệ ít nhất một câu và chơi đến hết trận. Trận bỏ dở
            không có EXP. Không giới hạn số trận có thưởng mỗi ngày.
          </Text>
        </View>
      </View>
    </View>
  );
}

const iconSizes = { compact: 18, regular: 26 };
function AwardIcon({
  color,
  compact,
  icon,
}: {
  readonly color: string;
  readonly compact: boolean;
  readonly icon: StudyIconName;
}) {
  const { colors, layout } = useTheme();
  const size = compact ? iconSizes.compact : iconSizes.regular;
  if (icon === 'close')
    return (
      <View
        style={[
          layout.itemsCenter,
          layout.justifyCenter,
          {
            backgroundColor: color,
            borderRadius: size,
            height: size - 2,
            width: size - 2,
          },
        ]}
      >
        <StudyIcon color={colors.white} name="close" size={size - 4} />
      </View>
    );
  return <StudyIcon color={color} name={icon} size={size} />;
}
