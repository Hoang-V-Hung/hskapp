import type { Dispatch, SetStateAction } from 'react';

import { createContext, useContext, useLayoutEffect } from 'react';

import type { Paths } from '@/navigation/paths';

export type HiddenTabs = Partial<Record<Paths.Game | Paths.Learn, Visibility>>;
type Visibility = 'timed' | boolean;
export const CompanionVisibility = createContext<
  Dispatch<SetStateAction<HiddenTabs>> | undefined
>(undefined);

// The tab stays mounted during a lesson or a match. Track each tab separately
// so a paused session doesn't hide the companion elsewhere.
export function useHideCompanion(
  tab: Paths.Game | Paths.Learn,
  hidden: Visibility,
) {
  const update = useContext(CompanionVisibility);
  useLayoutEffect(() => {
    if (!hidden || !update) return;
    update((previous) => ({ ...previous, [tab]: hidden }));
    return () => {
      update((previous) => ({ ...previous, [tab]: false }));
    };
  }, [hidden, tab, update]);
}
