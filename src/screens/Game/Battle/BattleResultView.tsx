import { Text, TouchableOpacity, View } from 'react-native';

import { useTheme } from '@/theme';

import { SpiritStoneIcon } from '@/components/atoms/SpiritStoneIcon';
import { StudyIcon } from '@/components/atoms/StudyIcon';
import { UserAvatar } from '@/components/atoms/UserAvatar';

import { GameArt, Waves } from '../components/GameArt';
import { GameScreen, GameTitle, OpponentAvatar } from '../components/GameUI';

export type MatchResultData = {
  readonly correctCount: number;
  readonly isDraw: boolean;
  readonly isWin: boolean;
  readonly myScore: number;
  readonly opponentName: string;
  readonly opponentScore: number;
  readonly spiritStonesEarned: number;
  readonly totalQuestions: number;
};

type Props = {
  readonly isSaving: boolean;
  readonly onExit: () => void;
  readonly onPlayAgain: () => void;
  readonly opponentPhoto?: null | string;
  readonly photoUrl?: null | string;
  readonly result: MatchResultData;
};

export function BattleResultView({
  isSaving,
  onExit,
  onPlayAgain,
  opponentPhoto = undefined,
  photoUrl = undefined,
  result,
}: Props) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const button = [
    layout.itemsCenter,
    layout.justifyCenter,
    { borderRadius: 16, minHeight: 48, padding: 9 },
    isSaving && { opacity: 0.6 },
  ];
  const actionProps = {
    accessibilityRole: 'button',
    accessibilityState: { disabled: isSaving },
    disabled: isSaving,
  } as const;
  return (
    <GameScreen>
      <GameTitle onBack={onExit} title="Kết quả trận đấu" />
      <View>
        <Waves result />
        <View style={[layout.itemsCenter, { gap: 5, marginBottom: 18 }]}>
          <View style={{ maxWidth: 248, width: '59%' }}>
            <GameArt name="trophy" />
          </View>
          <Text
            accessibilityRole="header"
            style={[
              fonts.primary,
              fonts.weight_900,
              fonts.alignCenter,
              { fontSize: 36 },
            ]}
          >
            {result.isDraw
              ? 'HÒA NHAU'
              : result.isWin
                ? 'BẠN THẮNG'
                : 'BẠN THUA'}
          </Text>
        </View>
        <View
          style={[
            backgrounds.white,
            {
              borderColor: colors.panelBorder,
              borderRadius: 16,
              borderWidth: 1,
              gap: 13,
              marginHorizontal: 14,
              padding: 13,
            },
          ]}
        >
          <View style={[layout.row, layout.itemsCenter]}>
            <FinalScore name="Bạn" photoUrl={photoUrl} score={result.myScore} />
            <View
              style={[
                backgrounds.blueTint,
                layout.itemsCenter,
                layout.justifyCenter,
                { borderRadius: 17, height: 34, width: 34 },
              ]}
            >
              <Text style={[fonts.inkNavy, fonts.weight_800]}>VS</Text>
            </View>
            <FinalScore
              name={result.opponentName}
              peer
              photoUrl={opponentPhoto}
              score={result.opponentScore}
            />
          </View>
          <View style={[layout.row, { gap: 10 }]}>
            <Metric value={`${result.correctCount}/${result.totalQuestions}`} />
            <Metric
              stones
              value={
                result.spiritStonesEarned
                  ? `+${result.spiritStonesEarned} LT`
                  : '0 LT'
              }
            />
          </View>
          {result.spiritStonesEarned === 0 && (
            <Text
              style={[fonts.inkMuted, { fontSize: 13, textAlign: 'center' }]}
            >
              Trận chưa đủ điều kiện hoặc bạn đã hết lượt thưởng hôm nay.
            </Text>
          )}
        </View>
      </View>
      <View style={{ gap: 12, marginTop: 16, paddingHorizontal: 14 }}>
        <TouchableOpacity
          {...actionProps}
          onPress={onPlayAgain}
          style={[...button, backgrounds.primaryAction]}
        >
          <Text style={[fonts.white, fonts.weight_800, fonts.size_20]}>
            Đấu ván nữa
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          {...actionProps}
          onPress={onExit}
          style={[...button, { borderColor: colors.primary, borderWidth: 1.5 }]}
        >
          <Text style={[fonts.primary, fonts.weight_700, { fontSize: 19 }]}>
            Về sảnh trò chơi
          </Text>
        </TouchableOpacity>
      </View>
    </GameScreen>
  );
}

function FinalScore({
  name,
  peer = false,
  photoUrl = undefined,
  score,
}: {
  readonly name: string;
  readonly peer?: boolean;
  readonly photoUrl?: null | string;
  readonly score: number;
}) {
  const { fonts, layout } = useTheme();
  return (
    <View style={[layout.flex_1, layout.itemsCenter, { gap: 3 }]}>
      {peer ? (
        <OpponentAvatar name={name} photoUrl={photoUrl} size={50} />
      ) : (
        <UserAvatar photoUrl={photoUrl} size={50} />
      )}
      <Text
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        numberOfLines={1}
        style={[
          fonts.inkNavy,
          fonts.weight_700,
          { fontSize: 15, maxWidth: '100%' },
        ]}
      >
        {name}
      </Text>
      <Text style={[fonts.inkNavy, fonts.weight_900, { fontSize: 28 }]}>
        {score}
      </Text>
    </View>
  );
}

function Metric({
  stones = false,
  value,
}: {
  readonly stones?: boolean;
  readonly value: string;
}) {
  const { backgrounds, colors, fonts, layout } = useTheme();
  return (
    <View
      style={[
        layout.flex_1,
        backgrounds.blueTint,
        { borderRadius: 13, gap: 4, paddingHorizontal: 11, paddingVertical: 9 },
      ]}
    >
      <View style={[layout.row, layout.itemsCenter, { gap: 5 }]}>
        {stones ? (
          <SpiritStoneIcon size={21} />
        ) : (
          <StudyIcon color={colors.inkNavy} name="target" size={18} />
        )}
        <Text
          style={[
            fonts.inkNavy,
            fonts.weight_500,
            { flexShrink: 1, fontSize: 14 },
          ]}
        >
          {stones ? 'Linh Thạch' : 'Câu đúng'}
        </Text>
      </View>
      <Text
        style={[
          stones ? fonts.primary : fonts.inkNavy,
          fonts.weight_900,
          { fontSize: 22 },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}
