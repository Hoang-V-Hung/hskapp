import { NativeModules } from 'react-native';

import { API_ORIGIN } from '../config';
import { remoteMediaUrl } from '../media';
import { getAuthSessionVersion, getToken } from '../storage';
import {
  accountScope,
  isOffline,
  readOffline,
  removeOffline,
  writeOffline,
} from './store';

export interface OfflineFiles {
  download(
    scope: string,
    url: string,
    token: string,
  ): Promise<{ bytes: number; uri: string }>;
  isConnected?(): Promise<boolean>;
  removePack(scope: string): Promise<void>;
}
export const offlineFiles = NativeModules.OfflineContent as
  OfflineFiles | undefined;

export type CachedMedia = {
  bytes: number;
  directory: string;
  uri: string;
  url: string;
};

type CachedResponse = { at: number; body: unknown; key: string; size: number };
export class OfflineUnavailableError extends Error {
  constructor() {
    super('Dữ liệu này chưa được lưu trên máy. Hãy kết nối mạng để mở.');
    this.name = 'OfflineUnavailableError';
  }
}
const MAX_RESPONSES = 80;
const MAX_TEXT = 16 * 1024 * 1024;
const MAX_LESSONS = 40;
const MAX_LESSON_TEXT = 24 * 1024 * 1024;
const MAX_MEDIA = 128 * 1024 * 1024;
// Keep a small FIFO index in MMKV. Opening a single lesson should not parse every
// cached question, and a dashboard update should not rewrite all previous responses.
type CacheEntry = Pick<CachedResponse, 'key' | 'size'>;

function createContentCache(
  name: string,
  legacyKey: string,
  limit: number,
  byteLimit: number,
) {
  const indexKey = `cache:${name}`;
  const bodyKey = (key: string) => `${indexKey}:${key}`;
  const readIndex = (scope: string) =>
    readOffline<CacheEntry[] | undefined>(indexKey, undefined, scope);
  const legacy = (scope: string) =>
    readOffline<CachedResponse[]>(legacyKey, [], scope);

  function select(matches: (key: string) => boolean): CachedResponse[] {
    const scope = accountScope();
    if (!scope) return [];
    const index = readIndex(scope);
    if (!index) return legacy(scope).filter(({ key }) => matches(key));
    return index.flatMap(({ key }) => {
      if (!matches(key)) return [];
      const entry = readOffline<CachedResponse | undefined>(
        bodyKey(key),
        undefined,
        scope,
      );
      return entry ? [entry] : [];
    });
  }

  function save(key: string, body: unknown, size: number, scope: string) {
    if (size > byteLimit || scope !== accountScope()) return;
    const index = readIndex(scope);
    // Only migrate this account on a successful write. Keep the old format
    // readable until the new entries and their index have all been persisted.
    const previous = index ? [] : legacy(scope);
    const entries = (index ?? previous)
      .filter((item) => item.key !== key)
      .map((item) => ({ key: item.key, size: item.size }));
    entries.push({ key, size });
    let bytes = entries.reduce((sum, entry) => sum + entry.size, 0);
    const expired: CacheEntry[] = [];
    while (entries.length > limit || bytes > byteLimit) {
      const oldest = entries.shift()!;
      bytes -= oldest.size;
      expired.push(oldest);
    }
    if (previous.length > 0) {
      const keep = new Set(entries.map((entry) => entry.key));
      for (const item of previous) {
        if (item.key !== key && keep.has(item.key))
          writeOffline(bodyKey(item.key), item, scope);
      }
    }
    writeOffline(bodyKey(key), { at: Date.now(), body, key, size }, scope);
    writeOffline(indexKey, entries, scope);
    if (previous.length > 0) removeOffline(legacyKey, scope);
    for (const item of expired) removeOffline(bodyKey(item.key), scope);
  }
  const hasData = (scope: string) =>
    (readIndex(scope) ?? legacy(scope)).length > 0;
  return { hasData, save, select };
}

const responses = createContentCache(
  'responses',
  'responses-v2',
  MAX_RESPONSES,
  MAX_TEXT,
);
const lessons = createContentCache(
  'lessons',
  'lessons-v1',
  MAX_LESSONS,
  MAX_LESSON_TEXT,
);
export const hasCachedContent = () => {
  const scope = accountScope();
  return !!scope && (responses.hasData(scope) || lessons.hasData(scope));
};
export const cachedResponses = responses.select;
export const cachedLessons = lessons.select;
export const readCachedLesson = (key: string) =>
  lessons.select((id) => id === key).at(0);
export const cachedMedia = () => readOffline<CachedMedia[]>('media-v2', []);
export const readCachedResponse = (key: string) =>
  responses.select((id) => id === key).at(0) ??
  readOffline<CachedResponse | null>(key, null);

export function cacheResponse(key: string, body: unknown, scope: string) {
  if (scope !== accountScope()) return;
  const size = JSON.stringify(body).length * 2;
  if (size > 2_000_000) return;
  responses.save(key, body, size, scope);
  // Before responses-v2 the URL itself was the storage key.
  removeOffline(key, scope);
}

export function collectMedia(data: unknown): string[] {
  const urls = new Set<string>();
  const visit = (value: unknown, key = '') => {
    if (typeof value === 'string') {
      if (
        (/^(?:.*(?:audio|image)(?:Url|Path|Urls|Images)|scanUrl|optionImages)$/i.test(
          key,
        ) ||
          /\.(mp3|wav|m4a|png|jpe?g|webp)(?:[?#]|$)/i.test(value)) &&
        !/^(data:|file:|content:)/i.test(value)
      ) {
        try {
          const url = remoteMediaUrl(value);
          if (url && /^https?:/i.test(url) && !/\.pdf(?:[?#]|$)/i.test(url))
            urls.add(url);
        } catch {
          // Ignore invalid media URLs.
        }
      }
    } else if (Array.isArray(value)) value.forEach((item) => visit(item, key));
    else if (value && typeof value === 'object')
      Object.entries(value).forEach(([name, item]) => visit(item, name));
  };
  visit(data);
  return [...urls];
}

export async function loadLesson<T>(
  key: string,
  load: () => Promise<T>,
  isComplete: (data: T) => boolean,
): Promise<T> {
  const scope = accountScope();
  const version = getAuthSessionVersion();
  const saved = isOffline() ? readCachedLesson(key) : undefined;
  const sameAccount = () =>
    scope === accountScope() && version === getAuthSessionVersion();
  const reopen = (entry: CachedResponse) => {
    void warmLessonMedia(entry.body);
    return entry.body as T;
  };
  if (saved) return reopen(saved);

  let data: T;
  try {
    data = await load();
  } catch (error) {
    const status = (error as { response?: { status?: number } })?.response
      ?.status;
    if (
      sameAccount() &&
      (error instanceof OfflineUnavailableError ||
        (status !== undefined ? status >= 500 : isOffline()))
    ) {
      const fallback = readCachedLesson(key);
      if (fallback) return reopen(fallback);
    }
    throw error;
  }
  if (!sameAccount()) throw new Error('Phiên đăng nhập đã thay đổi.');
  if (scope && isComplete(data)) {
    try {
      if (!isOffline() || !readCachedLesson(key)) {
        lessons.save(key, data, JSON.stringify(data).length * 2, scope);
      }
    } catch {
      // A failed cache write must not prevent opening the lesson online.
    }
    void warmLessonMedia(data);
  }
  return data;
}
const waiting = new Map<string, string>();
let running = false;
export async function warmLessonMedia(data: unknown): Promise<void> {
  const scope = accountScope();
  if (!scope || !offlineFiles || (!data && waiting.size === 0)) return;
  const urls = collectMedia(data);
  const existing = new Set(
    urls.length > 0 ? cachedMedia().map((item) => item.url) : [],
  );
  for (const [url, owner] of waiting) {
    if (owner !== scope) waiting.delete(url);
  }
  // Queue media only for lessons the learner opens, including over mobile data.
  for (const url of urls.slice(0, 150)) {
    if (!existing.has(url) && waiting.size < 150) waiting.set(url, scope);
  }
  if (running || isOffline()) return;
  running = true;
  const version = getAuthSessionVersion();
  try {
    for (const [url, owner] of waiting) {
      if (
        isOffline() ||
        scope !== accountScope() ||
        version !== getAuthSessionVersion()
      )
        break;
      waiting.delete(url);
      if (owner !== scope || cachedMedia().some((item) => item.url === url))
        continue;
      const directory = `${scope}|recent|${Date.now()}|${Math.random().toString(36).slice(2)}`;
      try {
        const file = await offlineFiles.download(
          directory,
          url,
          new URL(url).origin === API_ORIGIN ? getToken() || '' : '',
        );
        if (scope !== accountScope() || version !== getAuthSessionVersion()) {
          await offlineFiles.removePack(directory);
          break;
        }
        const media = [...cachedMedia(), { url, ...file, directory }];
        let bytes = media.reduce((sum, item) => sum + item.bytes, 0);
        const expired: CachedMedia[] = [];
        while (media.length > 150 || bytes > MAX_MEDIA) {
          const item = media.shift()!;
          bytes -= item.bytes;
          expired.push(item);
        }
        writeOffline('media-v2', media, scope);
        await Promise.all(
          expired.map((item) =>
            offlineFiles.removePack(item.directory).catch(() => undefined),
          ),
        );
      } catch {
        await offlineFiles.removePack(directory).catch(() => undefined);
        if (
          isOffline() &&
          scope === accountScope() &&
          version === getAuthSessionVersion()
        ) {
          waiting.set(url, scope);
          break;
        }
        // The lesson stays available when an individual media file fails to download.
      }
    }
  } finally {
    running = false;
    // An account switch may have queued its own lesson while the previous job was stopping.
    if (waiting.size && version !== getAuthSessionVersion())
      void warmLessonMedia(null);
  }
}
