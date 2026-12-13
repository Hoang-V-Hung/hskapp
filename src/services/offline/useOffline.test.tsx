import {
  focusManager,
  onlineManager,
  QueryClient,
} from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react-native';
import {
  AppState,
  type AppStateStatus,
  DeviceEventEmitter,
} from 'react-native';

import { API_BASE_URL, API_ORIGIN } from '../config';
import { clearAuthSession, saveAuthSession } from '../storage';
import { cacheResponse } from './cache';
import { getConnectionStatus, setConnectionStatus } from './store';
import { offlineFetch } from './transport';
import {
  retryBackendConnection,
  useIsOffline,
  useOfflineRuntime,
} from './useOffline';

jest.mock('./sync', () => ({ syncOfflineEvents: jest.fn() }));
jest.mock('./cache', () => ({
  ...jest.requireActual<typeof import('./cache')>('./cache'),
  offlineFiles: {
    addListener: jest.fn(),
    isConnected: () => mockDeviceConnected(),
    removeListeners: jest.fn(),
  },
}));

let changeAppState: (state: AppStateStatus) => void;
const mockDeviceConnected = jest.fn<Promise<boolean>, []>();
const confirmDelay = 1000;
const timeoutDelay = 4000;
const retryDelay = 5000;
const onlineDelay = 30_000;
const networkChangeDelay = 300;
const unauthorized = 401;
const networkError = new TypeError('Network request failed');

function renderRuntime() {
  const client = new QueryClient();
  return renderHook(() => {
    useOfflineRuntime(client);
    return useIsOffline();
  });
}

const advance = (delay: number) =>
  act(() => jest.advanceTimersByTimeAsync(delay));

beforeEach(() => {
  jest.useFakeTimers();
  mockDeviceConnected.mockResolvedValue(false);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, handler) => {
    changeAppState = handler;
    return { remove: jest.fn() };
  });
  jest.spyOn(globalThis, 'fetch');
});

afterEach(() => {
  cleanup();
  clearAuthSession();
  setConnectionStatus('online');
  focusManager.setFocused(undefined);
  onlineManager.setOnline(true);
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('keeps the app online when the first check times out and the retry reaches the API', async () => {
  jest
    .mocked(fetch)
    .mockImplementationOnce(
      (_, init) =>
        new Promise((_, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(networkError);
          });
        }),
    )
    .mockResolvedValueOnce(new Response());
  const { result } = renderRuntime();

  await advance(timeoutDelay);
  expect(result.current).toBe(false);
  await advance(confirmDelay);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenLastCalledWith(
    API_ORIGIN + '/',
    expect.objectContaining({ method: 'GET' }),
  );
  expect(result.current).toBe(false);
});

test('enters offline mode after two failures and tries to reconnect within five seconds', async () => {
  jest
    .mocked(fetch)
    .mockResolvedValueOnce(new Response(undefined, { status: 503 }))
    .mockRejectedValueOnce(networkError)
    .mockResolvedValueOnce(new Response(undefined, { status: 404 }));
  const { result } = renderRuntime();

  await advance(0);
  expect(result.current).toBe(false);
  await advance(confirmDelay);
  expect(result.current).toBe(true);
  expect(getConnectionStatus()).toBe('offline');
  expect(onlineManager.isOnline()).toBe(false);
  await advance(retryDelay);
  expect(result.current).toBe(false);
  expect(onlineManager.isOnline()).toBe(true);
});

test('a restored Android network clears the offline label and triggers a fresh check', async () => {
  jest
    .mocked(fetch)
    .mockRejectedValueOnce(networkError)
    .mockRejectedValueOnce(networkError)
    .mockResolvedValueOnce(new Response());
  renderRuntime();
  await advance(confirmDelay);
  expect(getConnectionStatus()).toBe('offline');
  act(() => {
    DeviceEventEmitter.emit('hskOfflineConnection', true);
  });
  expect(getConnectionStatus()).toBe('unreachable');
  await advance(networkChangeDelay);
  expect(getConnectionStatus()).toBe('online');
  expect(onlineManager.isOnline()).toBe(true);
});

test('distinguishes a server outage from loss of Internet and retries on demand', async () => {
  mockDeviceConnected.mockResolvedValue(true);
  jest
    .mocked(fetch)
    .mockRejectedValueOnce(networkError)
    .mockRejectedValueOnce(networkError)
    .mockResolvedValueOnce(new Response());
  const { result } = renderRuntime();
  await advance(confirmDelay);
  expect(getConnectionStatus()).toBe('unreachable');
  expect(result.current).toBe(true);
  await act(retryBackendConnection);
  expect(getConnectionStatus()).toBe('online');
  expect(onlineManager.isOnline()).toBe(true);
  expect(result.current).toBe(false);
});

test('HTTP 503 is a server error even if the device connection flag is stale', async () => {
  jest
    .mocked(fetch)
    .mockResolvedValue(new Response(undefined, { status: 503 }));
  renderRuntime();
  await advance(confirmDelay);
  expect(getConnectionStatus()).toBe('unreachable');
});

test('a successful immediate retry wins over a late failure from the background check', async () => {
  let rejectBackground!: (reason: unknown) => void;
  setConnectionStatus('offline');
  jest
    .mocked(fetch)
    .mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectBackground = reject;
        }),
    )
    .mockResolvedValueOnce(new Response());
  renderRuntime();
  await act(retryBackendConnection);
  rejectBackground(networkError);
  await advance(confirmDelay);
  expect(getConnectionStatus()).toBe('online');
});

test('starts a fresh check on resume and ignores the old result', async () => {
  let rejectOldCheck!: (reason: unknown) => void;
  jest
    .mocked(fetch)
    .mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectOldCheck = reject;
        }),
    )
    .mockResolvedValueOnce(new Response(undefined, { status: 404 }));
  const { result } = renderRuntime();
  const oldSignal = jest.mocked(fetch).mock.calls[0][1]?.signal;

  act(() => {
    changeAppState('background');
  });
  expect(oldSignal?.aborted).toBe(true);
  await advance(onlineDelay);
  expect(fetch).toHaveBeenCalledTimes(1);
  act(() => {
    changeAppState('active');
  });
  rejectOldCheck(networkError);
  await advance(confirmDelay);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(result.current).toBe(false);
});

test('a live API reply takes precedence over the probe failures', async () => {
  jest
    .mocked(fetch)
    .mockRejectedValueOnce(networkError)
    .mockResolvedValueOnce(new Response(undefined, { status: 401 }))
    .mockRejectedValueOnce(networkError);
  const { result } = renderRuntime();

  await advance(0);
  await act(async () => {
    const reply = await offlineFetch(API_BASE_URL + '/auth/me');
    expect(reply.status).toBe(unauthorized);
  });
  await advance(confirmDelay);
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(result.current).toBe(false);
});

test('a failed GET can use saved data while the rest of the app stays online', async () => {
  const lesson = { id: 12, title: 'HSK 1' };
  saveAuthSession({ token: 'test-token', user: { id: 54 } });
  cacheResponse(
    `response:${new URL(API_BASE_URL).pathname}/practice-sets/12?`,
    lesson,
    `${API_BASE_URL}|54`,
  );
  jest
    .mocked(fetch)
    .mockResolvedValueOnce(new Response(undefined, { status: 404 }))
    .mockRejectedValueOnce(networkError)
    .mockResolvedValueOnce(new Response(undefined, { status: 404 }));
  const { result } = renderRuntime();

  await advance(0);
  await act(async () => {
    const reply = await offlineFetch(API_BASE_URL + '/practice-sets/12');
    expect(reply.headers.get('X-HSK-Offline')).toBe('1');
    expect(await reply.json()).toEqual(lesson);
  });
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(result.current).toBe(false);
});
