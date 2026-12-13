import { MatchingPlayerCard } from './MatchingPlayerCard';

type MatchingOpponentCardProps = {
  readonly busy?: boolean;
  readonly failed?: boolean;
  readonly isMatched?: boolean;
  readonly opponentName?: string;
  readonly photoUrl?: null | string;
  readonly ready?: boolean;
};

export function MatchingOpponentCard({
  busy = undefined,
  failed = undefined,
  isMatched = false,
  opponentName = undefined,
  photoUrl = undefined,
  ready = undefined,
}: MatchingOpponentCardProps) {
  return (
    <MatchingPlayerCard
      busy={busy}
      photoUrl={photoUrl}
      placeholder={!isMatched}
      statusText={
        failed
          ? 'Chưa ghép được'
          : isMatched
            ? ready
              ? 'Sẵn sàng'
              : 'Chờ sẵn sàng'
            : 'Chưa tìm thấy'
      }
      tone={failed ? 'error' : ready ? 'matched' : 'pending'}
      userName={isMatched ? (opponentName ?? 'Đối thủ') : 'Đối thủ'}
    />
  );
}

export default MatchingOpponentCard;
