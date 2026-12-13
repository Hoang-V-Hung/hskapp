import type { PropsWithChildren } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react-native';
import { io } from 'socket.io-client';

import { analyticsApi } from '../analytics/api';
import { useCheckIn } from '../analytics/useAnalytics';
import { authApi } from '../auth/api';
import { usePkGame } from '../game/usePkGame';
import { clearAuthSession, saveAuthSession } from '../storage';
import { getConnectionStatus, setConnectionStatus } from './store';

const mockConnected = jest.fn<Promise<boolean>, []>();
const mockEmit = jest.fn();
const mockOn = jest.fn<unknown, [string, (event: object) => void]>();
const networkError = new TypeError('Network request failed');
const userId = 2;
const startDelay = 250;
const tokenLifetime = 60_000;
let client: QueryClient;

jest.mock('socket.io-client', () => ({
  io: jest.fn(() => ({
    connect: jest.fn(),
    disconnect: jest.fn(),
    emit: mockEmit,
    on: mockOn,
    removeAllListeners: jest.fn(),
  })),
}));
jest.mock('./cache', () => ({
  offlineFiles: { isConnected: () => mockConnected() },
}));
jest.mock('./sync', () => ({ syncOfflineEvents: jest.fn() }));
jest.mock('../auth/api', () => ({ authApi: { getMe: jest.fn() } }));
jest.mock('../auth/useAuth', () => ({
  AUTH_QUERY_KEYS: { profile: ['profile'] },
}));
jest.mock('../analytics/api', () => ({ analyticsApi: { checkIn: jest.fn() } }));

function startSearch() {
  return renderHook(() => usePkGame(true, userId, 1, 1), { wrapper });
}

function wrapper({ children }: PropsWithChildren) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  client = new QueryClient({
    defaultOptions: { mutations: { networkMode: 'always', retry: false } },
  });
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(networkError);
  mockConnected.mockResolvedValue(true);
  saveAuthSession({
    token: 'test',
    tokenExpires: Date.now() + tokenLifetime,
    user: { id: userId },
  });
  setConnectionStatus('offline');
});

afterEach(() => {
  cleanup();
  client.clear();
  clearAuthSession();
  setConnectionStatus('online');
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('PK reconnects immediately instead of rejecting a search on a stale offline flag', async () => {
  jest.mocked(fetch).mockResolvedValueOnce(new Response());
  startSearch();
  await act(() => jest.advanceTimersByTimeAsync(startDelay));
  expect(getConnectionStatus()).toBe('online');
  expect(io).toHaveBeenCalledTimes(1);
});

test('a verified PK connection restores online mode even when the HTTP probe failed', async () => {
  const { result } = startSearch();
  await act(() => jest.advanceTimersByTimeAsync(startDelay));
  expect(getConnectionStatus()).toBe('unreachable');
  const connected = mockOn.mock.calls.find(
    ([event]) => event === 'pk_connected',
  )?.[1];
  act(() => {
    connected?.({ count: 1, hskLevel: 1, serverNow: Date.now(), userId });
  });
  expect(mockEmit).toHaveBeenCalledWith('find_match');
  expect(result.current.state.phase).toBe('searching');
  expect(getConnectionStatus()).toBe('online');
});

test('PK reports a confirmed network loss without opening a socket', async () => {
  mockConnected.mockResolvedValue(false);
  const { result } = startSearch();
  await act(() => jest.advanceTimersByTimeAsync(startDelay));
  expect(result.current.state.message).toContain('Hãy kết nối mạng');
  expect(io).not.toHaveBeenCalled();
});

test('PK cannot use a cached profile in place of refreshing an expired session', async () => {
  saveAuthSession({ token: 'expired', tokenExpires: 1, user: { id: userId } });
  const { result } = startSearch();
  await act(() => jest.advanceTimersByTimeAsync(startDelay));
  expect(result.current.state.message).toContain('máy chủ');
  expect(authApi.getMe).not.toHaveBeenCalled();
  expect(io).not.toHaveBeenCalled();
});

test('leaving during a retry cannot start a match later', async () => {
  let finish!: (response: Response) => void;
  jest.mocked(fetch).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const { unmount } = startSearch();
  await act(() => jest.advanceTimersByTimeAsync(startDelay));
  unmount();
  finish(new Response());
  await act(() => jest.advanceTimersByTimeAsync(0));
  expect(io).not.toHaveBeenCalled();
});

test('check-in retries reachability before sending exactly one attendance request', async () => {
  jest.mocked(fetch).mockResolvedValueOnce(new Response());
  jest.mocked(analyticsApi.checkIn).mockRejectedValueOnce(networkError);
  const { result } = renderHook(useCheckIn, { wrapper });
  await act(async () => {
    await expect(result.current.mutateAsync()).rejects.toBe(networkError);
  });
  expect(getConnectionStatus()).toBe('online');
  expect(analyticsApi.checkIn).toHaveBeenCalledTimes(1);
});
