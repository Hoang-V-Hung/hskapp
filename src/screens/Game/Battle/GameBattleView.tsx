import type { MatchResultData } from './BattleResultView';
import type { User } from '@/services/auth/types';
import type { PkMatchingState } from '@/services/game/pkMatchmaking';

import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { useStudyTimer } from '@/hooks/useStudyTimer';

import { GameNotice, GameScreen, GameTitle } from '../components/GameUI';
import { BattleHeader } from './BattleHeader';
import { BattleQuestionCard } from './BattleQuestionCard';
import { BattleResultView } from './BattleResultView';
import { BattleScoreBar } from './BattleScoreBar';

type Props = {
  readonly onAnswer: (questionId: number, optionId: string) => Promise<void>;
  readonly onComplete: (
    result: MatchResultData,
    durationInSeconds: number,
  ) => Promise<void>;
  readonly onExit: () => void;
  readonly onForfeit: () => void;
  readonly onPlayAgain: () => void;
  readonly profile: Pick<User, 'id' | 'photo'> | undefined;
  readonly state: PkMatchingState;
};

const second = 1000;
export function GameBattleView({
  onAnswer,
  onComplete,
  onExit,
  onForfeit,
  onPlayAgain,
  profile,
  state,
}: Props) {
  const { clockOffsetMs, lastAnswer, match, phase, result, room } = state;
  const { markActivity, takeSeconds } = useStudyTimer(
    phase === 'playing',
    'game_battle',
  );
  const timeLeft = useTimeLeft(
    room?.stage === 'playing' ? room.deadline : 0,
    clockOffsetMs ?? 0,
    phase === 'playing',
  );
  const [savedRoom, setSavedRoom] = useState<string>();
  const completedRoom = useRef<string | undefined>(undefined);
  const myId = profile?.id;
  const myScore = room?.scores.find((score) => score.userId === myId);
  const peerScore = room?.scores.find((score) => score.userId !== myId);
  const opponent = match?.players.find((player) => player.id !== myId);
  const question = room && match?.questions[room.index];
  const isMyTurn = room?.turnUserId === myId;
  const reward = result?.rewards?.find((entry) => entry.userId === myId);
  const final =
    phase === 'finished' && result && myScore && peerScore
      ? {
          correctCount: myScore.correctCount,
          isDraw: result.winnerId == undefined,
          isWin: result.winnerId === myId,
          myScore: myScore.score,
          opponentName: opponent?.name ?? 'Đối thủ',
          opponentScore: peerScore.score,
          totalQuestions: myScore.totalQuestions,
          spiritStonesEarned: reward?.spiritStonesAwarded ?? 0,
        }
      : undefined;
  useEffect(() => {
    if (!result || !final || completedRoom.current === result.roomId) return;
    completedRoom.current = result.roomId;
    void onComplete(final, takeSeconds()).finally(() => {
      setSavedRoom(result.roomId);
    });
  }, [result, final, onComplete, takeSeconds]);

  if (final)
    return (
      <BattleResultView
        isSaving={savedRoom !== result?.roomId}
        onExit={onExit}
        onPlayAgain={onPlayAgain}
        opponentPhoto={opponent?.photoUrl}
        photoUrl={profile?.photo?.path}
        result={final}
      />
    );
  if (!room || !match || !question || !opponent || !myScore || !peerScore)
    return (
      <GameScreen>
        <GameTitle duel onBack={onExit} title="Đấu PK" />
        <GameNotice message="Không còn dữ liệu trận đấu." />
      </GameScreen>
    );

  const canAnswer = isMyTurn && room.stage === 'playing' && timeLeft > 0;
  const answer = lastAnswer?.index === room.index ? lastAnswer : undefined;
  return (
    <GameScreen onActivity={markActivity}>
      <GameTitle
        duel
        onBack={() => {
          onForfeit();
        }}
        title="Đấu PK"
      />
      <View style={{ gap: 9, paddingHorizontal: 13 }}>
        <BattleScoreBar
          myScore={myScore}
          opponent={opponent}
          peerScore={peerScore}
          photoUrl={profile?.photo?.path}
        />
        <BattleHeader
          isMyTurn={isMyTurn}
          maxTurnsPerPlayer={
            isMyTurn ? myScore.totalQuestions : peerScore.totalQuestions
          }
          revealed={Boolean(answer)}
          timeLeft={timeLeft}
          turnNumber={Math.floor(room.index / 2) + 1}
        />
        <BattleQuestionCard
          answer={answer}
          canAnswer={canAnswer}
          key={room.index}
          onAnswer={onAnswer}
          question={question}
          questionNumber={room.index + 1}
          totalQuestions={match.questions.length}
        />
      </View>
    </GameScreen>
  );
}

function useTimeLeft(deadline: number, offset: number, running: boolean) {
  const end = running && deadline ? deadline - offset : 0;
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.ceil((end - Date.now()) / second)),
  );

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      const ms = end - Date.now();
      const seconds = Math.max(0, Math.ceil(ms / second));
      setRemaining(seconds);
      // Recalculate from the server deadline so a delayed tick cannot extend a turn.
      if (seconds > 0) timeout = setTimeout(tick, ms - (seconds - 1) * second);
    };
    tick();
    return () => {
      clearTimeout(timeout);
    };
  }, [end]);
  return end ? remaining : 0;
}

export default GameBattleView;
