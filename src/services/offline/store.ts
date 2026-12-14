import type {
  BackendPracticeSet,
  BackendQuestion,
  BackendTopicSummary,
} from '../education/types';
import type { BackendExam } from '../exams/types';
import type { Vocabulary } from '../vocabulary/types';

import { createMMKV } from 'react-native-mmkv';

import { API_BASE_URL } from '../config';
import { getUser, isAuthenticated, subscribeAuthSession } from '../storage';

const disk = createMMKV({ id: 'offline-learning-v1' });
export type LocalResult = {
  createdAt: string;
  id: string;
  result: Record<string, unknown>;
  sync: 'error' | 'local' | 'pending' | 'saved';
  title: string;
};
export interface OfflinePack {
  bytes: number;
  directory: string;
  downloadedAt: string;
  exams: BackendExam[];
  level: number;
  media: Record<string, string>;
  questions: BackendQuestion[];
  sets: BackendPracticeSet[];
  topics: BackendTopicSummary[];
  version: 1;
  words: Vocabulary[];
}
export type PendingEvent = {
  blocked?: boolean;
  body: Record<string, unknown>;
  error?: string;
  id: string;
  route: 'analytics/vocabulary-progress' | 'learning-scores/submit';
};
export const accountScope = (): null | string => {
  const id = getUser<{ id: number }>()?.id;
  return isAuthenticated() && id ? `${API_BASE_URL}|${id}` : null;
};
let revision = 0;
export type ConnectionStatus = 'offline' | 'online' | 'unreachable';
let connectionStatus: ConnectionStatus = 'online';
let responseVersion = 0;
let cachedScope: null | string = null;
let cachedPacks: OfflinePack[] | undefined;
let mediaIndex: { scope: string; urls: Map<string, string> } | undefined;
const listeners = new Set<() => void>();
const backendFailureListeners = new Set<() => void>();
export const notifyOffline = () => {
  revision += 1;
  listeners.forEach((listener) => listener());
};
export const subscribeOffline = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const offlineRevision = () => revision;
subscribeAuthSession(() => {
  cachedPacks = undefined;
  cachedScope = null;
  mediaIndex = undefined;
  notifyOffline();
});
export const readOffline = <T>(
  key: string,
  fallback: T,
  scope = accountScope(),
): T => {
  if (!scope) return fallback;
  try {
    const raw = disk.getString(`${scope}:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
function onStorageChange(key: string) {
  if (key.startsWith('pack:') || key === 'levels') cachedPacks = undefined;
  if (key === 'media-v2') mediaIndex = undefined;
  // Drafts and cached HTTP bodies do not change connectivity or pending results.
  if (
    key.startsWith('draft:') ||
    key.startsWith('cache:') ||
    key.startsWith('response:')
  )
    return;
  notifyOffline();
}

export const writeOffline = (
  key: string,
  value: unknown,
  scope = accountScope(),
) => {
  if (!scope)
    throw new Error('Hãy đăng nhập trước khi lưu dữ liệu ngoại tuyến.');
  disk.set(`${scope}:${key}`, JSON.stringify(value));
  onStorageChange(key);
};
export const removeOffline = (key: string, scope = accountScope()) => {
  if (!scope) return;
  disk.remove(`${scope}:${key}`);
  onStorageChange(key);
};
export const getPacks = (scope = accountScope()): OfflinePack[] => {
  if (cachedScope === scope && cachedPacks) return cachedPacks;
  cachedScope = scope;
  cachedPacks = readOffline<number[]>('levels', [], scope).flatMap((level) => {
    const pack = readOffline<null | OfflinePack>(`pack:${level}`, null, scope);
    return pack?.version === 1 &&
      Array.isArray(pack.sets) &&
      Array.isArray(pack.words)
      ? [pack]
      : [];
  });
  return cachedPacks;
};
export const getConnectionStatus = () => connectionStatus;
// Keep using the local cache in both failure modes, but distinguish them in the UI.
export const isOffline = () => connectionStatus !== 'online';
export const setConnectionStatus = (value: ConnectionStatus) => {
  if (connectionStatus !== value) {
    connectionStatus = value;
    notifyOffline();
  }
};
export const backendResponseVersion = () => responseVersion;
export const recordBackendResponse = () => {
  responseVersion += 1;
  setConnectionStatus('online');
};
export const reportBackendFailure = () => {
  backendFailureListeners.forEach((listener) => listener());
};
export const subscribeBackendFailure = (listener: () => void) => {
  backendFailureListeners.add(listener);
  return () => {
    backendFailureListeners.delete(listener);
  };
};
export const localMedia = (url: string): string | undefined => {
  const scope = accountScope();
  if (!scope) return;
  for (const pack of getPacks(scope))
    if (pack.media[url]) return pack.media[url];
  if (mediaIndex?.scope !== scope) {
    const media = readOffline<Array<{ uri: string; url: string }>>(
      'media-v2',
      [],
      scope,
    );
    mediaIndex = {
      scope,
      urls: new Map(media.map(({ uri, url }) => [url, uri])),
    };
  }
  return mediaIndex.urls.get(url);
};
export const getPendingEvents = () => readOffline<PendingEvent[]>('outbox', []);
export const newEventId = () =>
  `app_${Date.now()}_${Math.random().toString(36).slice(2, 14)}`;
export const enqueueEvent = (event: PendingEvent) => {
  let events = getPendingEvents();
  if (event.route === 'analytics/vocabulary-progress') {
    const older = events.find(
      (item) =>
        item.route === event.route &&
        item.body.vocabularyId === event.body.vocabularyId,
    );
    if (
      event.body.action === 'studied' &&
      older &&
      older.body.action !== 'studied'
    )
      return;
    events = events.filter(
      (item) =>
        item.route !== event.route ||
        item.body.vocabularyId !== event.body.vocabularyId,
    );
  }
  if (events.length >= 2000)
    throw new Error('Bộ nhớ đồng bộ đã đầy. Hãy kết nối mạng để lưu tiến độ.');
  writeOffline('outbox', [...events, event]);
};
export const getLocalResults = () => readOffline<LocalResult[]>('results', []);
export const updateLocalResult = (
  id: string,
  patch: Partial<LocalResult>,
  scope: string,
) => {
  writeOffline(
    'results',
    readOffline<LocalResult[]>('results', [], scope).map((item) =>
      item.id === id ? { ...item, ...patch } : item,
    ),
    scope,
  );
};
