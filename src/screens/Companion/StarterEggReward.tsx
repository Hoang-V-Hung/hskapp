import { useIsFocused } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useReducedMotion } from '@/navigation/useReducedMotion';

import { APP_STORAGE_KEYS, authStorage, getUser } from '@/services/storage';

import { StarterEggDialog } from './StarterEggDialog';
import { usePetCatalog, usePetOverview } from './useGarden';

type Check =
  'done' | { before: string | undefined } | { ids: string[]; version: number };

export function StarterEggReward({
  deferred,
  onOpen,
}: {
  readonly deferred: boolean;
  readonly onOpen: () => void;
}) {
  const account = getUser<{ id: number }>()?.id;
  const key = `${APP_STORAGE_KEYS.BEFORE_STARTER_EGG}.${account}`;
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const [active, setActive] = useState(
    () => AppState.currentState === 'active',
  );
  const [check, setCheck] = useState<Check>(() => ({
    before: authStorage.getString(key),
  }));
  const canShow = active && focused && !deferred;
  const watching = check !== 'done' && 'before' in check;
  const pending = check !== 'done' && 'ids' in check ? check : undefined;
  // Study sync invalidates this query. Observe it even when the floating
  // companion is hidden in a lesson, until the first qualifying day.
  const { data: garden } = usePetOverview(1, watching && canShow);
  const { data: catalog } = usePetCatalog(
    pending?.version,
    !!pending && canShow,
  );
  const reward =
    pending &&
    catalog &&
    garden?.eggs.find(
      (egg) =>
        pending.ids.includes(egg.id) &&
        egg.status === 'stored' &&
        egg.design.product === catalog.starterEgg,
    );

  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
    });
    return () => {
      listener.remove();
    };
  }, []);

  // Save only the IDs seen before qualification. This also covers a final
  // study ping sent as the app goes into the background.
  useEffect(() => {
    if (!account) return;
    if (watching && check.before !== undefined) {
      authStorage.set(key, check.before);
    } else if (check === 'done' || (reward && canShow)) {
      authStorage.remove(key);
    }
  }, [account, canShow, check, key, reward, watching]);

  // The first streak and the gift are committed together by the server.
  // Freeze the new IDs at that transition so a later purchase cannot qualify.
  if (watching && garden) {
    if (garden.streak === 0) {
      const before = garden.eggs.map((egg) => egg.id).join(',');
      if (before !== check.before) setCheck({ before });
    } else {
      const known = check.before?.split(',');
      const ids = known
        ? garden.eggs
            .filter((egg) => egg.status === 'stored' && !known.includes(egg.id))
            .map((egg) => egg.id)
        : [];
      setCheck(
        ids.length > 0 ? { ids, version: garden.catalogVersion } : 'done',
      );
    }
  } else if (pending && catalog && !reward) {
    setCheck('done');
  }

  if (!reward || !canShow) return;
  return (
    <StarterEggDialog
      egg={reward}
      onClose={() => {
        setCheck('done');
      }}
      onOpen={() => {
        setCheck('done');
        onOpen();
      }}
      reduced={reduced}
    />
  );
}
