import { useIsFocused } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { untilStudyReset } from '@/services/analytics/studyTime';
import {
  type Catalog,
  type Command,
  type Egg,
  type Garden,
  type Pet,
  petKey,
  PetRequestError,
  petsApi,
  type Result,
  transactionId,
} from '@/services/companions';
import { useIsOffline } from '@/services/offline/useOffline';
import {
  getAuthSessionVersion,
  getUser,
  isAuthenticated,
} from '@/services/storage';

export type Controls = {
  active?: Pet;
  ask: (
    command: Command,
    title: string,
    message: string,
    button: string,
  ) => void;
  catalog: Catalog;
  garden: Garden;
  go: (page: Page) => void;
  hatch: (eggId: string) => void;
  now: number;
  pet?: Pet;
  select: (id: string) => void;
};
export type Page =
  'care' | 'eggs' | 'feed' | 'food' | 'gacha' | 'shop' | 'skins' | 'wallet';
export type Prompt = {
  button: string;
  command: Command;
  message: string;
  requestId: string;
  title: string;
};
export type Receipt = {
  command: Command;
  previous?: Pet;
  previousEgg?: Egg;
  result: Result;
};

export function useGarden(initialPage: 'care' | 'eggs' | 'feed' = 'care') {
  const client = useQueryClient();
  const account = getUser<{ id: number }>()?.id;
  const offline = useIsOffline();
  const focus = useIsFocused();
  const overview = usePetOverview(1, focus);
  const garden = overview.data;
  const catalogQuery = usePetCatalog(garden?.catalogVersion, focus);
  const [page, setPage] = useState<Page>(initialPage);
  const [selected, setSelected] = useState<string>();
  const [prompt, setPrompt] = useState<Prompt>();
  const [receipt, setReceipt] = useState<Receipt>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const catalog = catalogQuery.data;
  const active = garden?.companions.find((item) => item.active);
  const pet =
    garden?.companions.find((item) => item.id === selected) ??
    active ??
    garden?.companions[0];
  const offset = garden
    ? Date.parse(garden.serverNow) - overview.dataUpdatedAt
    : 0;
  const skillStep = 30_000;
  const skillTime = useServerTime(
    offset,
    !!active?.skill.readyAt && focus,
    skillStep,
  );
  const now = Math.max(skillTime, overview.dataUpdatedAt + offset);
  const reload = () =>
    Promise.all([overview.refetch(), catalogQuery.refetch()]);
  const go = (next: Page) => {
    if (lock.current) return;
    setReceipt(undefined);
    setPage(next);
  };
  const back = () => {
    if (lock.current) return true;
    if (prompt) {
      setPrompt(undefined);
      return true;
    }
    // Page changes are local to the garden, not navigation history.
    return false;
  };
  const ask: Controls['ask'] = (command, title, message, button) => {
    if (lock.current || offline) return;
    setError('');
    setPrompt({ button, command, message, requestId: transactionId(), title });
  };
  const hatch: Controls['hatch'] = (eggId) => {
    if (
      !focus ||
      prompt ||
      receipt ||
      overview.isError ||
      catalogQuery.isError ||
      !garden?.eggs.some((egg) => egg.id === eggId && egg.status === 'ready')
    )
      return;
    void execute({ id: eggId, type: 'hatch' }, transactionId());
  };
  async function confirm() {
    if (prompt) await execute(prompt.command, prompt.requestId);
  }
  async function execute(command: Command, requestId: string) {
    if (!account || lock.current || offline) return;
    lock.current = true;
    setBusy(true);
    const session = getAuthSessionVersion();
    setPrompt(undefined);
    setError('');
    try {
      const result = await petsApi.execute(command, requestId);
      if (session !== getAuthSessionVersion()) return;
      const changed = result.companion;
      if (changed) setSelected(changed.id);
      if (command.type === 'remove') setSelected(undefined);
      if (
        command.type === 'feed' ||
        command.type === 'activate' ||
        command.type === 'hatch' ||
        command.type === 'remove' ||
        command.type === 'equip'
      )
        setPage('care');
      if (command.type === 'incubate') setPage('eggs');
      const previousEgg =
        command.type === 'hatch'
          ? garden?.eggs.find((egg) => egg.id === command.id)
          : undefined;
      const previous = changed
        ? garden?.companions.find((item) => item.id === changed.id)
        : undefined;
      await client.invalidateQueries({ queryKey: petKey(account) });
      // Start the reward sequence once the synchronization overlay has closed.
      if (session === getAuthSessionVersion())
        setReceipt({ command, previous, previousEgg, result });
    } catch (error_) {
      if (session !== getAuthSessionVersion()) return;
      const reason =
        error_ instanceof Error
          ? error_.message
          : 'Không thể cập nhật linh thú.';
      if (error_ instanceof PetRequestError && error_.uncertain) {
        setPrompt({
          button: 'Thử lại',
          command,
          message: reason,
          requestId,
          title: 'Kiểm tra giao dịch',
        });
      } else setError(reason);
      await client.invalidateQueries({ queryKey: petKey(account) });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const controls: Controls | undefined =
    catalog && garden
      ? {
          active,
          ask,
          catalog,
          garden,
          go,
          hatch,
          now,
          pet,
          select: setSelected,
        }
      : undefined;
  return {
    back,
    busy,
    clearError: () => {
      setError('');
    },
    confirm,
    controls,
    error,
    go,
    loading: overview.isLoading || catalogQuery.isLoading,
    offline,
    offset,
    page,
    prompt,
    receipt,
    reload,
    stale: overview.isError || catalogQuery.isError,
  };
}

// The garden and floating companion must use the same versioned artwork,
// including any outfit selected on another device.
export function usePetCatalog(version: number | undefined, enabled: boolean) {
  const account = getUser<{ id: number }>()?.id;
  const offline = useIsOffline();
  return useQuery({
    enabled:
      !!account &&
      isAuthenticated() &&
      enabled &&
      !offline &&
      version !== undefined,
    queryFn: ({ signal }) => petsApi.catalog(signal),
    queryKey: [...petKey(account ?? ''), 'catalog', version],
    retry: false,
  });
}

export function usePetOverview(page = 1, enabled = true) {
  const offline = useIsOffline();
  const account = getUser<{ id: number }>()?.id;
  return useQuery({
    enabled: !!account && isAuthenticated() && enabled && !offline,
    queryFn: ({ signal }) => petsApi.overview(page, signal),
    queryKey: [...petKey(account ?? ''), 'me', page],
    // Refresh the daily and weekly limits even if the screen stays open overnight.
    refetchInterval: ({ state }) => {
      if (!state.data || page !== 1) return false;
      const serverTime =
        Date.parse(state.data.serverNow) + (Date.now() - state.dataUpdatedAt);
      if (!Number.isFinite(serverTime)) return false;
      // Refresh the status at hatchAt. Only an API response marked "ready" enables hatching.
      const incubating = state.data.eggs.find(
        (egg) => egg.status === 'incubating',
      );
      const hatch = Date.parse(incubating?.hatchAt ?? '');
      const reset = untilStudyReset(serverTime);
      const nextRefresh =
        Number.isFinite(hatch) && !state.error
          ? Math.min(reset, hatch - serverTime)
          : reset;
      return Math.max(clockStep, nextRefresh);
    },
    refetchOnMount: 'always',
    retry: false,
    staleTime: 0,
  });
}

const clockStep = 1000;
export function useServerTime(
  offset: number,
  enabled = true,
  delay = clockStep,
) {
  const [tick, setTick] = useState(Date.now);
  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => {
      setTick(Date.now());
    }, delay);
    return () => {
      clearInterval(timer);
    };
  }, [enabled, delay]);
  return tick + offset;
}
