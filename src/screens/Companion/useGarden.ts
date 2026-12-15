import { useIsFocused } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { untilStudyReset } from '@/services/analytics/studyTime';
import {
  type Catalog,
  type Command,
  type Egg,
  formatLT,
  type Garden,
  type Pet,
  petKey,
  PetRequestError,
  petsApi,
  type Result,
  transactionId,
} from '@/services/companions';
import { isOffline } from '@/services/offline/store';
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
    quote?: { discount?: boolean; price: number },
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
  batch?: Batch;
  button: string;
  command: Command;
  message: string;
  offer?: {
    balance: number;
    discount?: boolean;
    limit: number;
    price: number;
    unit: string;
    version: number;
  };
  requestId: string;
  title: string;
};
export type Receipt = {
  command: Command;
  previous?: Pet;
  previousEgg?: Egg;
  result: Result;
};

type Batch = {
  completed: Result[];
  quantity: number;
  version: number;
};

// Each purchase is a separate throttled POST. Bound the work per confirmation,
// including free items, and let the server apply any discounts per purchase.
const batchLimit = 10;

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
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const lock = useRef(false);
  const canContinue = useRef(focus);
  useEffect(() => {
    canContinue.current = focus;
    return () => {
      canContinue.current = false;
    };
  }, [focus]);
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
  const ask: Controls['ask'] = (command, title, message, button, quote) => {
    if (lock.current || offline || !garden) return;
    setError('');
    const offer =
      quote && command.type === 'buy' && command.kind !== 'skin'
        ? {
            ...quote,
            balance: garden.balance,
            limit:
              quote.price === 0
                ? batchLimit
                : Math.max(
                    1,
                    Math.min(
                      batchLimit,
                      Math.floor(garden.balance / quote.price),
                    ),
                  ),
            unit: command.kind === 'egg' ? 'trứng' : 'phần',
            version: garden.catalogVersion,
          }
        : undefined;
    setPrompt({
      button,
      command,
      message,
      offer,
      requestId: transactionId(),
      title,
    });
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
  async function confirm(quantity = 1) {
    if (!prompt || !garden) return;
    if (offline || overview.isError || catalogQuery.isError) {
      setPrompt(undefined);
      return;
    }
    if (
      prompt.offer &&
      (prompt.offer.version !== garden.catalogVersion ||
        prompt.offer.balance !== garden.balance)
    ) {
      setPrompt(undefined);
      setError(
        'Giá hoặc số dư đã thay đổi. Vui lòng kiểm tra lại trước khi mua.',
      );
      return;
    }
    const batch =
      prompt.offer && Number.isSafeInteger(quantity) && quantity > 1
        ? {
            completed: [],
            quantity: Math.min(quantity, prompt.offer.limit),
            version: garden.catalogVersion,
          }
        : prompt.batch;
    await execute(prompt.command, prompt.requestId, batch);
  }
  async function execute(command: Command, requestId: string, batch?: Batch) {
    if (!account || lock.current || offline) return;
    lock.current = true;
    setBusy(true);
    const session = getAuthSessionVersion();
    setPrompt(undefined);
    setError('');
    const completed = batch ? [...batch.completed] : [];
    let currentId = requestId;
    try {
      let result: Result;
      // Keep the same ID on an uncertain retry. Only a confirmed purchase
      // advances the order and gets a fresh ID for the next item.
      for (;;) {
        if (batch)
          setProgress(`Đang mua ${completed.length + 1}/${batch.quantity}`);
        result = await petsApi.execute(command, currentId);
        if (session !== getAuthSessionVersion()) return;
        if (!batch) break;
        completed.push(result);
        if (completed.length >= batch.quantity) {
          result = {
            ...result,
            discount: completed.reduce(
              (sum, item) => sum + (item.discount ?? 0),
              0,
            ),
            paid: totalPaid(completed),
            quantity: completed.length,
          };
          break;
        }
        if (!canContinue.current || isOffline())
          throw new Error('Đã dừng mua các món còn lại.');
        if (result.catalogVersion !== batch.version)
          throw new Error('Cửa hàng đã cập nhật. Vui lòng kiểm tra lại giá.');
        currentId = transactionId();
      }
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
      const paid = totalPaid(completed);
      const summary =
        batch && completed.length > 0
          ? `Đã mua ${completed.length}/${batch.quantity}${paid === undefined ? '' : ' · Đã trả ' + formatLT(paid)}. `
          : '';
      await client.invalidateQueries({ queryKey: petKey(account) });
      if (session !== getAuthSessionVersion()) return;
      if (error_ instanceof PetRequestError && error_.uncertain) {
        setPrompt({
          batch: batch ? { ...batch, completed } : undefined,
          button: 'Thử lại',
          command,
          message:
            summary +
            reason +
            (batch
              ? ` Thử lại để kiểm tra món thứ ${completed.length + 1} và tiếp tục đơn hàng.`
              : ''),
          requestId: currentId,
          title: 'Kiểm tra giao dịch',
        });
      } else setError(summary + reason);
    } finally {
      lock.current = false;
      setBusy(false);
      setProgress('');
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
    progress,
    prompt,
    receipt,
    reload,
    stale: overview.isError || catalogQuery.isError,
  };
}

function totalPaid(results: Result[]) {
  if (results.some((item) => item.paid === undefined)) return;
  return results.reduce((sum, item) => sum + (item.paid ?? 0), 0);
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
