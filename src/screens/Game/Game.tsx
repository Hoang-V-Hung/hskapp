// @refresh reset
import { useIsFocused } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import type { Paths } from '@/navigation/paths';
import { useTabLeaveGuard } from '@/navigation/tabLeaveGuard';
import type { RootTabParamList } from '@/navigation/types';
import { useScreenBackHandler } from '@/navigation/useScreenBackHandler';
import { useTheme } from '@/theme';

import { IllustratedTabHeader } from '@/components/molecules/IllustratedTabHeader';

import { AUTH_QUERY_KEYS, useProfile } from '@/services/auth/useAuth';
import { AppAlert } from '@/services/feedback/appAlert';
import {
  PK_HISTORY_QUERY_KEYS,
  type PkHistoryPage,
  usePkHistory,
} from '@/services/game/pkHistory';
import { usePkGame } from '@/services/game/usePkGame';
import {
  getTotalExperience,
  useExperienceLeaderboard,
} from '@/services/leaderboard';
import { isOffline } from '@/services/offline/store';

import { GameBattleView } from './Battle';
import { GameArt } from './components/GameArt';
import { GameMatchCard } from './components/GameMatchCard';
import { GameScreen, GameTitle, PlayerCard } from './components/GameUI';
import { LeaderboardView } from './components/LeaderboardView';
import { PkHistory } from './components/PkHistory';
import { GameMatchingView } from './Matching';

type GameParameters = NonNullable<RootTabParamList[Paths.Game]>;
type GameProps = {
  readonly navigation?: { setParams: (parameters: GameParameters) => void };
  readonly route?: { params?: GameParameters };
  readonly targetView?: GameView;
};
type GameView = NonNullable<GameParameters['targetView']>;

export function GameContent({
  navigation = undefined,
  route = undefined,
  targetView: propertyTargetView = undefined,
}: GameProps) {
  const isFocused = useIsFocused();
  const queryClient = useQueryClient();
  const [matchAttempt, setMatchAttempt] = useState(0);
  const leavingDialog = useRef(false);

  // Lấy targetView và timestamp từ route params hoặc props
  const currentTargetView = route?.params?.targetView ?? propertyTargetView;
  const currentTimestamp = route?.params?.timestamp;
  const currentKey = currentTargetView
    ? `${currentTargetView}_${currentTimestamp ?? 0}`
    : undefined;

  const [screen, setScreen] = useState<{ key?: string; view: GameView }>({
    key: currentKey,
    view: currentTargetView ?? 'main',
  });
  // A new tab navigation may open the leaderboard directly from Home.
  if (screen.key !== currentKey) {
    setScreen({ key: currentKey, view: currentTargetView ?? 'main' });
  }
  const viewState = screen.view;
  const inBattle = viewState === 'matching' || viewState === 'battle';
  if (!isFocused && inBattle && screen.key === currentKey) {
    setScreen({ key: currentKey, view: 'main' });
  }

  const { data: profile } = useProfile();
  const leaderboard = useExperienceLeaderboard();
  const leaderboardData = leaderboard.data;
  const gameLeaderboardList = leaderboardData?.leaderboard ?? [];
  const currentUserItem = gameLeaderboardList.find(
    (item) => item.id === profile?.id,
  );
  const userTotalXp = Math.max(
    currentUserItem?.totalExp ?? leaderboardData?.myTotalExp ?? 0,
    getTotalExperience(profile),
  );
  const userLevel = Math.max(currentUserItem?.level ?? 1, profile?.level ?? 1);
  const [historyPage, setHistoryPage] = useState(1);
  const history = usePkHistory(
    profile?.id,
    historyPage,
    isFocused && viewState === 'main',
  );

  const firstHistoryPage = queryClient.getQueryData<PkHistoryPage>([
    ...PK_HISTORY_QUERY_KEYS.user(profile?.id),
    1,
  ]);
  const totalHistoryPages = Math.max(
    1,
    history.data?.totalPages ?? firstHistoryPage?.totalPages ?? historyPage,
  );
  if (history.data && historyPage > totalHistoryPages)
    setHistoryPage(totalHistoryPages);

  const setViewState = useCallback(
    (newView: GameView) => {
      setScreen({ key: currentKey, view: newView });
      if (newView === 'main') {
        navigation?.setParams({ targetView: 'main', timestamp: Date.now() });
      }
    },
    [currentKey, navigation],
  );

  const {
    answer: handleAnswer,
    ready: handleReady,
    state,
  } = usePkGame(
    isFocused && inBattle,
    profile?.id,
    profile?.currentHskLevel ?? 1,
    matchAttempt,
  );
  const handleSearch = () => {
    if (isOffline()) {
      AppAlert.warning(
        'PK cần kết nối mạng',
        'Hãy kết nối mạng để tìm đối thủ.',
      );
      return;
    }
    setMatchAttempt((value) => value + 1);
    setViewState('matching');
  };

  const handleBattleComplete = async () => {
    setHistoryPage(1);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEYS.profile }),
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] }),
      queryClient.invalidateQueries({
        queryKey: PK_HISTORY_QUERY_KEYS.user(profile?.id),
      }),
    ]);
  };

  // Cập nhật Lịch sử thi đấu và BXH khi hoàn thành trận PK trở về sảnh
  const handleReturnToLobby = () => {
    setViewState('main');
  };

  const confirmLeaveBattle = useCallback(
    (proceed?: () => void) => {
      if (leavingDialog.current) return;
      leavingDialog.current = true;
      const dismiss = () => {
        leavingDialog.current = false;
      };
      AppAlert.confirm(
        'Rời trận PK',
        'Rời trận đang đấu sẽ được tính là đầu hàng.',
        [
          { onPress: dismiss, style: 'cancel', text: 'Tiếp tục đấu' },
          {
            onPress: () => {
              dismiss();
              setViewState('main');
              proceed?.();
            },
            style: 'destructive',
            text: 'Rời trận',
          },
        ],
        { cancelable: true, onDismiss: dismiss },
      );
    },
    [setViewState],
  );

  useTabLeaveGuard(confirmLeaveBattle, inBattle && state.phase === 'playing');
  useScreenBackHandler(() => {
    if (inBattle && state.phase === 'playing') confirmLeaveBattle();
    else setViewState('main');
    return true;
  }, viewState !== 'main');

  if (inBattle) {
    return state.phase === 'playing' || state.phase === 'finished' ? (
      <GameBattleView
        onAnswer={handleAnswer}
        onComplete={handleBattleComplete}
        onExit={handleReturnToLobby}
        onForfeit={confirmLeaveBattle}
        onPlayAgain={handleSearch}
        state={state}
      />
    ) : (
      <GameMatchingView
        onCancel={handleReturnToLobby}
        onReady={handleReady}
        state={state}
      />
    );
  }
  if (viewState === 'rules') return <GameRules onBack={handleReturnToLobby} />;
  const player = {
    level: userLevel,
    name:
      [profile?.fullName, profile?.username].find((name) => name?.trim()) ??
      'Người chơi',
    photoUrl: profile?.photo?.path,
    totalExp: userTotalXp,
  };
  if (viewState === 'leaderboard')
    return (
      <LeaderboardView
        onBack={handleReturnToLobby}
        player={player}
        query={leaderboard}
      />
    );
  return (
    <GameScreen>
      <IllustratedTabHeader
        subtitle="Thử thách tiếng Trung cùng bạn bè"
        title={'Game PK\n(1 vs 1)'}
      >
        <GameArt name="controller" />
      </IllustratedTabHeader>
      <View style={{ gap: 10, paddingHorizontal: 11 }}>
        <PlayerCard player={player} />
        <GameMatchCard
          onRules={() => {
            setViewState('rules');
          }}
          onSearch={handleSearch}
        />
        <PkHistory
          history={history}
          onLeaderboard={() => {
            setViewState('leaderboard');
          }}
          onPage={setHistoryPage}
          page={historyPage}
          totalPages={totalHistoryPages}
        />
      </View>
    </GameScreen>
  );
}

const rules = [
  [
    'Tối đa 10 câu mỗi trận',
    'Hai người luân phiên trả lời bộ câu hỏi chung từ máy chủ.',
  ],
  [
    '10 giây mỗi lượt',
    'Hết giờ mà chưa bấm là mất câu đó, lượt chuyển sang đối thủ.',
  ],
  [
    'Nhanh và đúng ăn nhiều điểm',
    '100 điểm nền, cộng tối đa 50 theo tốc độ; đúng liên tiếp lên hệ số tới x3.',
  ],
  [
    'Kết quả từ máy chủ',
    'Trận hoàn tất: thắng +30 EXP, hòa +15 EXP, thua +5 EXP khi có trả lời hợp lệ. Trận bỏ dở không có EXP.',
  ],
];
function GameRules({ onBack }: { readonly onBack: () => void }) {
  const { colors, fonts } = useTheme();
  const paragraph = [fonts.inkMuted, { fontSize: 14, lineHeight: 21 }];
  return (
    <GameScreen>
      <GameTitle onBack={onBack} title="Thông tin luật chơi" />
      <View style={{ gap: 12, paddingHorizontal: 16 }}>
        <Text style={[fonts.inkNavy, fonts.weight_800, fonts.size_20]}>
          Chế độ thi đấu
        </Text>
        {rules.map(([label, description]) => (
          <View
            key={label}
            style={{
              borderColor: colors.panelBorder,
              borderRadius: 12,
              borderWidth: 1,
              gap: 6,
              padding: 14,
            }}
          >
            <Text style={[fonts.inkNavy, fonts.weight_700, fonts.size_16]}>
              {label}
            </Text>
            <Text style={paragraph}>{description}</Text>
          </View>
        ))}
        <Text style={[fonts.inkNavy, fonts.weight_800, fonts.size_16]}>
          Đấu trường PK tiếng Trung hoạt động thế nào?
        </Text>
        <Text style={paragraph}>
          Hai người cùng trình độ HSK được ghép trực tiếp và luân phiên trả lời
          10 câu từ máy chủ, mỗi người 5 câu. Mỗi lượt có 10 giây; điểm và kết
          quả được máy chủ xác nhận.
        </Text>
        <Text style={paragraph}>
          Mỗi trận hoàn tất đủ điều kiện đều được cộng EXP, không giới hạn số
          trận có thưởng trong ngày. Hãy trả lời hợp lệ ít nhất một câu và chơi
          đến hết trận để nhận EXP.
        </Text>
      </View>
    </GameScreen>
  );
}
export default GameContent;
