import { Paths } from './paths';

export const TAB_ITEMS = {
  [Paths.Game]: { icon: 'game', label: 'Trò chơi' },
  [Paths.Home]: { icon: 'home', label: 'Trang chủ' },
  [Paths.Learn]: { icon: 'learn', label: 'Học tập' },
  [Paths.Profile]: { icon: 'profile', label: 'Cài đặt' },
  [Paths.Statistics]: { icon: 'stats', label: 'Thống kê' },
} as const;
