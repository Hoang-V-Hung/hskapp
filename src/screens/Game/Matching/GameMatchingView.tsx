import { useState } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { Button } from '@/components/atoms';

import { useProfile } from '@/services/auth/useAuth';
import { AppAlert } from '@/services/feedback/appAlert';
import { type PkMatchingState } from '@/services/game/pkMatchmaking';

import { GameScreen, GameTitle } from '../components/GameUI';
import { MatchingOpponentCard } from './MatchingOpponentCard';
import { MatchingPlayerCard } from './MatchingPlayerCard';
import { MatchingProgressBar } from './MatchingProgressBar';
import { MatchingVsBadge } from './MatchingVsBadge';

type GameMatchingViewProps = {
  readonly onCancel: () => void;
  readonly onReady: () => Promise<void>;
  readonly state: PkMatchingState;
};

export function GameMatchingView({
  onCancel,
  onReady,
  state,
}: GameMatchingViewProps) {
  const { colors } = useTheme();
  const profileQuery = useProfile();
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
  const myReady = !!state.room?.readyUserIds.includes(profile?.id ?? 0);
  const peerReady = !!state.room?.readyUserIds.includes(opponentId ?? 0);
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
      ? 'Đối thủ: ' +
        opponentName +
        '. ' +
        (myReady
          ? 'Đang chờ đối thủ xác nhận sẵn sàng.'
          : 'Bấm Sẵn sàng để bắt đầu khi cả hai đã xác nhận.')
      : state.phase === 'connecting'
        ? 'Đang kết nối máy chủ để tìm người chơi thật.'
        : 'Đang tìm người chơi cùng HSK ' +
          String(level) +
          '.' +
          (state.onlineCount === undefined
            ? ''
            : ' Có ' + String(state.onlineCount) + ' người đang kết nối.');
  return (
    <GameScreen>
      <GameTitle
        onBack={onCancel}
        title={matched ? 'Đã ghép trận' : 'Tìm đối thủ PK'}
      />
      <View
        style={{
          alignItems: 'center',
          paddingBottom: 24,
          paddingHorizontal: 20,
          paddingTop: 32,
        }}
      >
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            marginBottom: 28,
            width: '100%',
          }}
        >
          <MatchingPlayerCard
            busy={searching}
            photoUrl={profile?.photo?.path}
            statusText={
              failed
                ? 'Kết nối gián đoạn'
                : matched
                  ? myReady
                    ? 'Sẵn sàng'
                    : 'Chờ sẵn sàng'
                  : state.phase === 'connecting'
                    ? 'Đang kết nối'
                    : 'Đang chờ ghép'
            }
            tone={failed ? 'error' : myReady ? 'matched' : 'pending'}
            userName={
              [profile?.fullName, profile?.username].find((name) =>
                name?.trim(),
              ) ?? 'Bạn'
            }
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
        <Text
          accessibilityRole="header"
          style={{
            color: failed ? colors.red500 : colors.inkNavy,
            fontSize: 24,
            fontWeight: '800',
            marginBottom: 12,
            textAlign: 'center',
          }}
        >
          {title}
        </Text>
        <Text
          accessibilityLiveRegion="polite"
          style={{
            color: colors.inkMuted,
            fontSize: 14,
            lineHeight: 22,
            marginBottom: 24,
            paddingHorizontal: 8,
            textAlign: 'center',
          }}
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
              readyBusy
                ? 'Đang xác nhận sẵn sàng'
                : myReady
                  ? 'Đang chờ đối thủ'
                  : 'Sẵn sàng vào trận'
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
            style={{
              backgroundColor: myReady ? colors.gray50 : colors.primaryAction,
              marginBottom: 12,
              minHeight: 52,
            }}
            title={myReady ? 'Đang chờ đối thủ' : 'Sẵn sàng vào trận'}
          />
        ) : undefined}
        <Button
          accessibilityRole="button"
          fullWidth
          onPress={onCancel}
          style={{
            minHeight: 52,
            ...(failed
              ? { backgroundColor: colors.primaryAction }
              : { borderColor: colors.gray100 }),
          }}
          title={
            failed ? 'Về sảnh' : matched ? 'Rời màn ghép trận' : 'Dừng tìm kiếm'
          }
          variant={failed ? 'primary' : 'outline'}
        />
      </View>
    </GameScreen>
  );
}

export default GameMatchingView;
