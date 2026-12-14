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
import { educationApi } from '../education/api';
import { clearAuthSession, saveAuthSession } from '../storage';
import { vocabularyApi } from '../vocabulary/api';
import {
  cacheResponse,
  loadLesson,
  readCachedLesson,
  readCachedResponse,
} from './cache';
import { readLearningDraft, useLearningDraft } from './drafts';
import {
  getConnectionStatus,
  localMedia,
  offlineRevision,
  readOffline,
  removeOffline,
  setConnectionStatus,
  writeOffline,
} from './store';
import { offlineContent, offlineFetch } from './transport';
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

test('migrates cached responses and lessons without leaking them to a different account', async () => {
  const user = { id: 604 };
  saveAuthSession({ token: 'a', user });
  const lesson = { id: 21, title: 'Bài cũ' };
  const entry = { at: 1, body: lesson, key: 'set:21', size: 100 };
  writeOffline('lessons-v1', [entry]);
  writeOffline('responses-v2', [{ ...entry, key: 'response:old' }]);
  expect(readCachedLesson('set:21')?.body).toEqual(lesson);
  expect(readCachedResponse('response:old')?.body).toEqual(lesson);
  const updated = { id: 22, title: 'Bài mới' };
  await loadLesson(
    'set:22',
    () => Promise.resolve(updated),
    () => true,
  );
  cacheResponse('response:new', updated, API_BASE_URL + '|604');
  expect(readOffline<unknown>('lessons-v1', undefined)).toBeUndefined();
  expect(readOffline<unknown>('responses-v2', undefined)).toBeUndefined();
  setConnectionStatus('offline');
  const load = jest.fn();
  expect(await loadLesson('set:21', load, () => true)).toEqual(lesson);
  expect(await loadLesson('set:22', load, () => true)).toEqual(updated);
  expect(load).not.toHaveBeenCalled();
  expect(readCachedResponse('response:old')?.body).toEqual(lesson);
  expect(readCachedResponse('response:new')?.body).toEqual(updated);
  saveAuthSession({ token: 'b', user: { id: 605 } });
  expect(readCachedResponse('response:new')).toBeNull();
  expect(readCachedLesson('set:21')).toBeUndefined();
});

test('offline vocabulary counts deduplicate words and preserve search and pagination', async () => {
  saveAuthSession({ token: 'c', user: { id: 606 } });
  const words = [
    { hskLevel: 1, id: 1, topic: 'Chào hỏi' },
    { hskLevel: 1, id: 2, topic: 'Chào hỏi' },
    { hskLevel: 2, id: 3, topic: 'Số' },
  ];
  await loadLesson(
    'vocabulary-topic:sample',
    () => Promise.resolve(words),
    () => true,
  );
  cacheResponse(
    'response:' + new URL(API_BASE_URL).pathname + '/vocabulary?',
    { data: [words[0]] },
    API_BASE_URL + '|606',
  );
  setConnectionStatus('offline');
  expect(
    offlineContent(new URL(API_BASE_URL + '/vocabulary/topic-counts')),
  ).toEqual({ 'Chào hỏi': 2, Số: 1 });
  expect(
    offlineContent(
      new URL(
        API_BASE_URL + '/vocabulary?hskLevel=1&search=chao&limit=1&page=2',
      ),
    ),
  ).toMatchObject({ data: [words[1]], total: 2 });
});

test('drafts save immediately without invalidating unrelated screens or writing across accounts', () => {
  saveAuthSession({ token: 'd', user: { id: 607 } });
  const key = 'exam:25';
  const revision = offlineRevision();
  const { rerender } = renderHook(
    (answer: string) => {
      useLearningDraft(key, true, { answers: { one: answer }, deadline: 1 });
    },
    { initialProps: 'A' },
  );
  rerender('B');
  expect(readLearningDraft(key)).toEqual({
    answers: { one: 'B' },
    deadline: 1,
  });
  expect(offlineRevision()).toBe(revision);
  saveAuthSession({ token: 'e', user: { id: 608 } });
  rerender('C');
  expect(readLearningDraft(key)).toEqual({});
});

test('media lookups follow cache replacement, removal and sign-in changes', () => {
  saveAuthSession({ token: 'f', user: { id: 609 } });
  const url = 'https://example.org/audio.mp3';
  writeOffline('media-v2', [{ uri: 'file:///one', url }]);
  expect(localMedia(url)).toBe('file:///one');
  writeOffline('media-v2', [{ uri: 'file:///two', url }]);
  expect(localMedia(url)).toBe('file:///two');
  removeOffline('media-v2');
  expect(localMedia(url)).toBeUndefined();
  writeOffline('media-v2', [{ uri: 'file:///three', url }]);
  expect(localMedia(url)).toBe('file:///three');
  saveAuthSession({ token: 'g', user: { id: 610 } });
  expect(localMedia(url)).toBeUndefined();
});

test('uses topic totals online and counts only downloaded words offline', async () => {
  const topic = {
    hskLevel: 1,
    icon: '',
    id: 'lesson-1',
    listeningCount: 0,
    pinyin: '',
    readingCount: 0,
    speakingCount: 0,
    titleCn: '',
    titleVi: 'Bài 1',
    topicKey: 'HSK1-L1',
    totalQuestions: 0,
    totalSets: 0,
    vocabularyCount: 25,
    writingCount: 0,
  };
  jest.spyOn(educationApi, 'getTopics').mockResolvedValue([topic]);
  const load = jest
    .spyOn(vocabularyApi, 'getAllForPractice')
    .mockResolvedValue([
      {
        hanzi: '你',
        hskLevel: 1,
        id: 1,
        meaning: 'bạn',
        pinyin: 'nǐ',
        topic: topic.topicKey,
      },
    ]);
  const summary = {
    id: topic.topicKey,
    title: topic.titleVi,
    wordCount: topic.vocabularyCount,
  };
  expect(await vocabularyApi.getTopicsForWriting(1)).toEqual([summary]);
  expect(load).not.toHaveBeenCalled();
  setConnectionStatus('offline');
  expect(await vocabularyApi.getTopicsForWriting(1)).toEqual([
    { ...summary, wordCount: 1 },
  ]);
  expect(load).toHaveBeenCalledTimes(1);
});
