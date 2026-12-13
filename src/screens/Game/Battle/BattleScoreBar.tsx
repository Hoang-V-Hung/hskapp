import type { PkPlayer, PkScore } from '@/services/game/pkMatchmaking';

import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { UserAvatar } from '@/components/atoms/UserAvatar';

import { OpponentAvatar } from '../components/GameUI';

type Props = {
  readonly myScore: PkScore;
  readonly opponent: PkPlayer;
  readonly peerScore: PkScore;
  readonly photoUrl?: null | string;
};

export function BattleScoreBar({
  myScore,
  opponent,
  peerScore,
  photoUrl = undefined,
}: Props) {
  const { backgrounds, fonts, layout } = useTheme();
  const total = myScore.score + peerScore.score;
  return (
    <View
      style={[backgrounds.blueTint, { borderRadius: 17, gap: 10, padding: 11 }]}
    >
      <View style={[layout.row, layout.itemsCenter, { gap: 8 }]}>
        <UserAvatar photoUrl={photoUrl} size={44} />
        <Score score={myScore} />
        <View
          style={[
            backgrounds.duelSky,
            layout.itemsCenter,
            layout.justifyCenter,
            { borderRadius: 24, height: 40, width: 46 },
          ]}
        >
          <Text style={[fonts.primary, fonts.weight_900, fonts.size_20]}>
            VS
          </Text>
        </View>
        <Score opponent={opponent} score={peerScore} />
        <OpponentAvatar
          name={opponent.name}
          photoUrl={opponent.photoUrl}
          size={44}
        />
      </View>
      <View
        style={[
          layout.row,
          backgrounds.duelAqua,
          { borderRadius: 8, height: 9 },
        ]}
      >
        <View
          style={[
            backgrounds.primary,
            { borderRadius: 8, flex: total ? myScore.score / total : 1 / 2 },
          ]}
        />
      </View>
    </View>
  );
}

function Score({
  opponent = undefined,
  score,
}: {
  readonly opponent?: PkPlayer;
  readonly score: PkScore;
}) {
  const { fonts, layout } = useTheme();
  return (
    <View
      style={[layout.flex_1, opponent ? layout.itemsEnd : layout.itemsStart]}
    >
      <Text
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        numberOfLines={1}
        style={[
          fonts.inkNavy,
          fonts.weight_600,
          { fontSize: 14, maxWidth: '100%' },
        ]}
      >
        {opponent?.name ?? 'Bạn'}
      </Text>
      <View
        style={[layout.row, layout.itemsCenter, { gap: 3, maxWidth: '100%' }]}
      >
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[
            fonts.inkNavy,
            fonts.weight_900,
            fonts.size_24,
            { flexShrink: 1 },
          ]}
        >
          {score.score}
        </Text>
        {score.combo > 1 ? (
          <Text style={[fonts.blueAccent, fonts.weight_800, fonts.size_12]}>
            ×{score.combo}
          </Text>
        ) : undefined}
      </View>
    </View>
  );
}
