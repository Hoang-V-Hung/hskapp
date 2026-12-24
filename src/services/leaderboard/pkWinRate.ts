import type { PkRecord } from './types';

const percentage = new Intl.NumberFormat('vi-VN', {
  maximumFractionDigits: 1,
  style: 'percent',
});

export function pkWinRate({ totalMatches, wins }: PkRecord) {
  return totalMatches > 0 ? percentage.format(wins / totalMatches) : '—';
}
