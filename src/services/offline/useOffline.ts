import {
  focusManager,
  onlineManager,
  type QueryClient,
} from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState, NativeEventEmitter } from 'react-native';

import { API_ORIGIN } from '../config';
import { subscribeAuthSession } from '../storage';
import { offlineFiles, warmLessonMedia } from './cache';
import {
  backendResponseVersion,
  type ConnectionStatus,
  getConnectionStatus,
  getPendingEvents,
  isOffline,
  offlineRevision,
  recordBackendResponse,
  setConnectionStatus,
  subscribeBackendFailure,
  subscribeOffline,
} from './store';
import { syncOfflineEvents } from './sync';

export const useOffline = () =>
  useSyncExternalStore(subscribeOffline, offlineRevision, offlineRevision);
export const useIsOffline = () =>
  useSyncExternalStore(subscribeOffline, isOffline, isOffline);
export const useConnectionStatus = () =>
  useSyncExternalStore(
    subscribeOffline,
    getConnectionStatus,
    getConnectionStatus,
  );

const PROBE_TIMEOUT = 4000;
const CONFIRM_AFTER = 1000;
const RETRY_OFFLINE_AFTER = 5000;
const CHECK_ONLINE_AFTER = 30_000;
const NETWORK_CHANGE_DELAY = 300;
const REFRESH_DELAY = 250;
const HTTP_OK = 200;
const HTTP_SERVER_ERROR = 500;

async function checkConnection(
  controller: AbortController,
): Promise<ConnectionStatus> {
  const timeout = setTimeout(() => {
    controller.abort();
  }, PROBE_TIMEOUT);
  try {
    // HomeController serves a small public response at /, outside /api/v1.
    const response = await fetch(API_ORIGIN + '/', {
      headers: { 'Cache-Control': 'no-cache' },
      method: 'GET',
      signal: controller.signal,
    });
    if (response.status >= HTTP_OK && response.status < HTTP_SERVER_ERROR)
      return 'online';
    return 'unreachable';
  } catch {
    const connected = await offlineFiles
      ?.isConnected?.()
      .catch(() => undefined);
    return connected === false ? 'offline' : 'unreachable';
  } finally {
    clearTimeout(timeout);
  }
}

// User-initiated retries bypass cached responses and the periodic retry delay.
export async function retryBackendConnection() {
  if (!isOffline()) return;
  const status = await checkConnection(new AbortController());
  if (status === 'online') recordBackendResponse();
  else if (isOffline()) setConnectionStatus(status);
}

export function useOfflineRuntime(client: QueryClient) {
  useEffect(() => {
    let alive = true;
    let state = AppState.currentState;
    let probeController: AbortController | undefined;
    let probeTimer: ReturnType<typeof setTimeout> | undefined;
    let confirmationPending = false;
    const synchronize = () => syncOfflineEvents();
    const stopProbe = () => {
      clearTimeout(probeTimer);
      confirmationPending = false;
      const previous = probeController;
      probeController = undefined;
      previous?.abort();
    };
    const probe = async (
      confirming = false,
      version = backendResponseVersion(),
    ) => {
      confirmationPending = false;
      const controller = new AbortController();
      probeController = controller;
      const status = await checkConnection(controller);
      if (probeController !== controller) return;
      probeController = undefined;
      let needsConfirmation = false;
      if (status === 'online') {
        recordBackendResponse();
        void warmLessonMedia(undefined);
      } else if (version === backendResponseVersion()) {
        // A real API reply received during these checks takes precedence.
        needsConfirmation = !confirming && !isOffline();
        if (!needsConfirmation) setConnectionStatus(status);
      }
      confirmationPending = needsConfirmation;
      probeTimer = needsConfirmation
        ? setTimeout(() => void probe(true, version), CONFIRM_AFTER)
        : setTimeout(
            () => {
              void probe();
              void synchronize();
            },
            isOffline() ? RETRY_OFFLINE_AFTER : CHECK_ONLINE_AFTER,
          );
    };
    const refresh = (delay = 0) => {
      stopProbe();
      if (state === 'background' || state === 'inactive') return;
      if (delay) probeTimer = setTimeout(() => void probe(), delay);
      else void probe();
    };
    // Android's network events can arrive in bursts during a Wi-Fi/cellular handoff.
    const connection = offlineFiles
      ? new NativeEventEmitter(offlineFiles as never).addListener(
          'hskOfflineConnection',
          (connected: boolean) => {
            if (connected && getConnectionStatus() === 'offline') {
              setConnectionStatus('unreachable');
            }
            refresh(NETWORK_CHANGE_DELAY);
          },
        )
      : undefined;
    let wasOffline = isOffline();
    let previousPending = getPendingEvents().length;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const changed = () => {
      const offline = isOffline();
      const changedMode = wasOffline !== offline;
      wasOffline = offline;
      const pending = getPendingEvents().length;
      if (pending < previousPending && !offline) {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => {
          if (!alive) return;
          void client.invalidateQueries({ queryKey: ['analytics'] });
          void client.invalidateQueries({ queryKey: ['auth', 'profile'] });
          void client.invalidateQueries({ queryKey: ['leaderboard'] });
          void client.invalidateQueries({ queryKey: ['pets'] });
        }, REFRESH_DELAY);
      }
      previousPending = pending;
      onlineManager.setOnline(!offline);
      if (changedMode) {
        void client.invalidateQueries();
        if (!offline) {
          void synchronize();
          void warmLessonMedia(undefined);
        }
      }
    };
    const unsubscribe = subscribeOffline(changed);
    const unsubscribeFailures = subscribeBackendFailure(() => {
      if (!probeController && !confirmationPending && !isOffline()) refresh();
    });
    const auth = subscribeAuthSession(() => {
      refresh();
      void synchronize();
    });
    const foreground = AppState.addEventListener('change', (nextState) => {
      state = nextState;
      focusManager.setFocused(state === 'active');
      if (state === 'active') {
        refresh();
        void synchronize();
      } else stopProbe();
    });
    refresh();
    changed();
    void synchronize();
    return () => {
      alive = false;
      stopProbe();
      connection?.remove();
      foreground.remove();
      auth();
      unsubscribe();
      unsubscribeFailures();
      clearTimeout(refreshTimer);
    };
  }, [client]);
}
