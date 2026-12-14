import type { useProfile } from '@/services/auth/useAuth';

import { useState } from 'react';
import { Text, View } from 'react-native';

import { useStudyLayout } from '@/hooks/useStudyLayout';
import { useTheme } from '@/theme';

import { Button } from '@/components/atoms';

import { profileName } from '@/services/auth/displayName';
import { AppAlert } from '@/services/feedback/appAlert';
import { type PkMatchingState } from '@/services/game/pkMatchmaking';

import { Laurel } from '../components/GameArt';
import { GameScreen, GameTitle } from '../components/GameUI';
import { MatchingOpponentCard } from './MatchingOpponentCard';
import { MatchingPlayerCard } from './MatchingPlayerCard';
import { MatchingProgressBar } from './MatchingProgressBar';
import { MatchingStage } from './MatchingStage';
import { MatchingVsBadge } from './MatchingVsBadge';

type GameMatchingViewProps = {
  readonly onCancel: () => void;
  readonly onReady: () => Promise<void>;
  readonly profileQuery: Pick<ReturnType<typeof useProfile>, 'data' | 'error'>;
  readonly state: PkMatchingState;
};

export function GameMatchingView({
  onCancel,
  onReady,
  profileQuery,
  state,
}: GameMatchingViewProps) {
  const { colors, fonts, layout } = useTheme();
  const { compact } = useStudyLayout();
  const profile = profileQuery.data;
  const [readyBusy, setReadyBusy] = useState(false);
  const level = state.hskLevel ?? profile?.currentHskLevel ?? 1;
  const matched = state.phase === 'matched';
  const failed = state.phase === 'error' || (!profile && !!profileQuery.error);
  const searching = !failed && !matched;
  const opponentId = state.match?.users.find((id) => id !== profile?.id);
  const opponent = state.match?.players.find((user) => user.id === opponentId);
  const opponentName =
    opponent?.name ??
    (opponentId ? 'Người chơi #' + String(opponentId) : 'Đối thủ');
  const myReady =
    matched && !!state.room?.readyUserIds.includes(profile?.id ?? 0);
  const peerReady =
    matched && !!state.room?.readyUserIds.includes(opponentId ?? 0);
  const handleReady = async () => {
    if (readyBusy || myReady) return;
    setReadyBusy(true);
    try {
      await onReady();
    } catch (error) {
      AppAlert.error(
        'Chưa thể sẵn sàng',
        error instanceof Error ? error.message : 'Vui lòng thử lại.',
      );
    } finally {
      setReadyBusy(false);
    }
  };
  const title = failed
    ? 'Chưa thể ghép trận'
    : matched
      ? 'Đã tìm thấy đối thủ'
      : state.phase === 'connecting'
        ? 'Đang kết nối PK'
        : 'Đang tìm đối thủ';

  const subtitle = failed
    ? (state.message ?? 'Không thể tải tài khoản. Vui lòng quay lại sảnh.')
    : matched
      ? myReady
        ? 'Đang chờ đối thủ xác nhận sẵn sàng.'
        : 'Nhấn “Sẵn sàng vào trận” để xác nhận. Trận đấu sẽ bắt đầu khi cả hai đã sẵn sàng.'
      : state.phase === 'connecting'
        ? 'Đang kết nối với máy chủ để tìm đối thủ.'
        : `Đang tìm người chơi cùng HSK ${level}.` +
          (state.onlineCount === undefined
            ? ''
            : ` Có ${state.onlineCount} người đang kết nối.`);
  const playerStatus = failed
    ? 'Kết nối gián đoạn'
    : matched
      ? myReady
        ? 'Sẵn sàng'
        : 'Chờ sẵn sàng'
      : state.phase === 'connecting'
        ? 'Đang kết nối'
        : 'Đang chờ ghép';
  const readyTitle = myReady ? 'Đang chờ đối thủ' : 'Sẵn sàng vào trận';
  const buttonTitle = [fonts.weight_800, fonts.alignCenter, { fontSize: 19 }];
  return (
    <GameScreen>
      <GameTitle
        illustration="matching"
        onBack={onCancel}
        title={matched ? 'Đã ghép trận' : 'Tìm đối thủ PK'}
      />
      <View
        style={[
          layout.row,
          layout.itemsCenter,
          { paddingBottom: 66, paddingHorizontal: 15, paddingTop: 38 },
          compact && {
            paddingBottom: 57,
            paddingHorizontal: 10,
            paddingTop: 26,
          },
        ]}
      >
        <MatchingStage />
        <MatchingPlayerCard
          busy={searching}
          photoUrl={profile?.photo?.path}
          statusText={playerStatus}
          tone={failed ? 'error' : myReady ? 'matched' : 'pending'}
          userName={profileName(profile, 'Bạn')}
        />
        <MatchingVsBadge active={searching} />
        <MatchingOpponentCard
          busy={searching}
          failed={failed}
          isMatched={matched}
          opponentName={opponentName}
          photoUrl={opponent?.photoUrl}
          ready={peerReady}
        />
      </View>
      <View style={{ paddingHorizontal: 17 }}>
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyCenter,
            { gap: 13, minHeight: 40 },
          ]}
        >
          {failed ? undefined : <Laurel />}
          <Text
            accessibilityRole="header"
            adjustsFontSizeToFit
            minimumFontScale={0.76}
            numberOfLines={2}
            style={[
              fonts.weight_900,
              fonts.alignCenter,
              failed ? fonts.red500 : fonts.inkNavy,
              { flexShrink: 1, fontSize: 26, letterSpacing: -0.5 },
              compact && { fontSize: 22 },
            ]}
          >
            {title}
          </Text>
          {failed ? undefined : <Laurel right />}
        </View>
        <Text
          accessibilityLiveRegion="polite"
          style={[
            fonts.alignCenter,
            fonts.inkMuted,
            {
              fontSize: 15,
              lineHeight: 21,
              marginBottom: 22,
              marginTop: 8,
              paddingHorizontal: 8,
            },
          ]}
        >
          {subtitle}
        </Text>
        <MatchingProgressBar
          active={searching}
          isMatched={matched}
          readyCount={state.room?.readyUserIds.length ?? 0}
        />
        {matched ? (
          <Button
            accessibilityLabel={
              readyBusy ? 'Đang xác nhận sẵn sàng' : readyTitle
            }
            accessibilityRole="button"
            accessibilityState={{
              busy: readyBusy,
              disabled: myReady || readyBusy,
            }}
            disabled={myReady || readyBusy}
            fullWidth
            loading={readyBusy}
            onPress={() => {
              void handleReady();
            }}
            style={{ marginBottom: 12, minHeight: 52 }}
            title={readyTitle}
            titleStyle={buttonTitle}
          />
        ) : undefined}
        <Button
          accessibilityRole="button"
          fullWidth
          onPress={onCancel}
          style={{ borderColor: colors.blueBorder, minHeight: 52 }}
          title={
            failed ? 'Về sảnh' : matched ? 'Rời màn ghép trận' : 'Dừng tìm kiếm'
          }
          titleStyle={matched ? fonts.weight_700 : buttonTitle}
          variant={matched ? 'outline' : 'primary'}
        />
      </View>
    </GameScreen>
  );
}

export default GameMatchingView;
