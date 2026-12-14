import type {
  BackendPracticeSet,
  BackendQuestion,
  BackendTopicSummary,
} from '../education/types';
import type { BackendExam } from '../exams/types';
import type { Vocabulary } from '../vocabulary/types';

import { API_BASE_URL } from '../config';
import { getAuthSessionVersion, getUser } from '../storage';
import {
  cachedLessons,
  cachedResponses,
  cacheResponse,
  hasCachedContent,
  OfflineUnavailableError,
  readCachedResponse,
} from './cache';
import {
  accountScope,
  getPacks,
  isOffline,
  recordBackendResponse,
  reportBackendFailure,
  subscribeOffline,
} from './store';

export { OfflineUnavailableError } from './cache';

const apiPath = new URL(API_BASE_URL).pathname;
const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const unique = <T extends { id: number | string }>(items: T[]) => [
  ...new Map(items.map((item) => [item.id, item])).values(),
];
export const offlineContent = (url: URL): unknown => {
  const route = url.pathname.slice(apiPath.length).replace(/^\//, '');
  const params = url.searchParams;
  const level = params.get('hskLevel');
  const levelNumber = Number(level);
  const topic = params.get('topic');
  const skill = params.get('skill');
  const search = normalize(params.get('search') ?? '');
  const id = Number(route.split('/')[1]);
  const packs = getPacks().filter(
    (pack) => !level || pack.level === levelNumber,
  );
  if (!packs.length && !hasCachedContent()) return undefined;

  const entities = <T>(name: string): T[] => {
    const path = apiPath + '/' + name;
    const entries = cachedResponses((key) => {
      const pathname = key.slice('response:'.length).split('?')[0];
      return (
        pathname === path ||
        (pathname.startsWith(path + '/') &&
          /^\d+$/.test(pathname.slice(path.length + 1)))
      );
    });
    return entries.flatMap((entry) => {
      const body = entry.body as { data?: T[] };
      return Array.isArray(body)
        ? body
        : Array.isArray(body?.data)
          ? body.data
          : body
            ? [body as T]
            : [];
    });
  };
  const filter = <
    T extends { hskLevel?: number; skill?: string; topic?: null | string },
  >(
    items: T[],
  ) =>
    items.filter(
      (item) =>
        (!level || item.hskLevel === levelNumber) &&
        (!topic || item.topic === topic) &&
        (!skill || item.skill === skill) &&
        (!search || normalize(JSON.stringify(item)).includes(search)),
    );
  const paginate = (items: unknown[]) => {
    const page = Math.max(1, Number(params.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.get('limit')) || 10));
    return {
      data: items.slice((page - 1) * limit, page * limit),
      hasNextPage: page * limit < items.length,
      limit,
      page,
      total: items.length,
      totalPages: Math.ceil(items.length / limit),
    };
  };
  if (route === 'practice-sets/topics') {
    return unique([
      ...packs.flatMap((pack) => pack.topics),
      ...entities<BackendTopicSummary>('practice-sets/topics'),
    ]).filter((topic) => !level || topic.hskLevel === levelNumber);
  }
  if (
    route === 'practice-sets' ||
    route === 'practice-sets/summary' ||
    /^practice-sets\/\d+$/.test(route)
  ) {
    const sets = unique(
      [
        ...packs.flatMap((pack) => pack.sets),
        ...entities<BackendPracticeSet>('practice-sets'),
        ...cachedLessons(
          (key) => key.startsWith('set:') || key.startsWith('practice-topic:'),
        ).flatMap(
          (entry) => entry.body as BackendPracticeSet | BackendPracticeSet[],
        ),
      ].sort(
        (a, b) =>
          Number(!!a.practiceSetQuestions?.length) -
          Number(!!b.practiceSetQuestions?.length),
      ),
    );
    if (route === 'practice-sets/summary') {
      const selected = filter(sets);
      return {
        totalQuestions: selected.reduce(
          (sum, set) => sum + (set.practiceSetQuestions?.length || 0),
          0,
        ),
        totalSets: selected.length,
      };
    }
    if (route === 'practice-sets') return paginate(filter(sets));
    return sets.find((set) => set.id === id);
  }
  if (
    route === 'vocabulary' ||
    route === 'vocabulary/topic-counts' ||
    /^vocabulary\/\d+$/.test(route)
  ) {
    const words = unique([
      ...packs.flatMap((pack) => pack.words),
      ...entities<Vocabulary>('vocabulary'),
      ...cachedLessons((key) => key.startsWith('vocabulary-topic:')).flatMap(
        (entry) => entry.body as Vocabulary[],
      ),
    ]);
    if (route === 'vocabulary') return paginate(filter(words));
    if (route === 'vocabulary/topic-counts') {
      const counts = new Map<string, number>();
      for (const { topic } of words) {
        if (topic) counts.set(topic, (counts.get(topic) ?? 0) + 1);
      }
      return Object.fromEntries(counts);
    }
    return words.find((word) => word.id === id);
  }
  if (route === 'exams' || /^exams\/\d+$/.test(route)) {
    const exams = unique(
      [
        ...packs.flatMap((pack) => pack.exams),
        ...entities<BackendExam>('exams'),
        ...cachedLessons((key) => key.startsWith('exam:')).map(
          (entry) => entry.body as BackendExam,
        ),
      ].sort(
        (a, b) => Number(!!a.sections?.length) - Number(!!b.sections?.length),
      ),
    );
    if (route === 'exams') return paginate(filter(exams));
    return exams.find((exam) => exam.id === id);
  }
  if (route === 'questions')
    return paginate(
      filter(
        unique([
          ...packs.flatMap((pack) => pack.questions),
          ...entities<BackendQuestion>('questions'),
        ]),
      ),
    );
  return undefined;
};
const cacheable = (route: string) =>
  /^(auth\/me|analytics\/dashboard|practice-sets(?:\/.*)?|exams(?:\/\d+)?|vocabulary(?:\/.*)?|questions|leaderboard\/streak|game\/(?:pk\/history|offline\/(?:words|top-scores)))$/.test(
    route,
  );
const response = (body: unknown) =>
  new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json', 'X-HSK-Offline': '1' },
    status: 200,
  });
const cacheKey = (url: URL) => {
  const pairs = [...url.searchParams.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return `response:${url.pathname}?${new URLSearchParams(pairs).toString()}`;
};
export const offlineFetch: typeof fetch = async (input, init) => {
  const request =
    input instanceof Request ? input : new Request(String(input), init);
  const url = new URL(request.url);
  const api = new URL(API_BASE_URL);
  const scope = accountScope();
  const version = getAuthSessionVersion();
  const route = url.pathname.slice(api.pathname.length).replace(/^\//, '');
  const backendRequest =
    url.origin === api.origin && url.pathname.startsWith(api.pathname + '/');
  const allowed =
    request.method === 'GET' && backendRequest && cacheable(route);
  const sameSession = () =>
    scope === accountScope() && version === getAuthSessionVersion();
  const cached = () => {
    if (!scope || !sameSession()) return undefined;

    if (route === 'auth/me') {
      const user = getUser();
      if (user) return response(user);
    }
    const stored = readCachedResponse(cacheKey(url));
    if (stored) return response(stored.body);
    const content = offlineContent(url);
    return content === undefined ? undefined : response(content);
  };
  if (isOffline()) {
    if (allowed) {
      const fallback = cached();
      if (fallback) return fallback;
      throw new OfflineUnavailableError();
    }
    throw new Error(
      'Tính năng này cần kết nối mạng. Tiến độ ngoại tuyến vẫn được giữ trên máy.',
    );
  }
  let result: Response;
  try {
    if (!allowed) result = await fetch(input, init);
    else {
      let unsubscribe = () => {};
      try {
        result = await Promise.race([
          fetch(input, init),
          new Promise<Response>((resolve, reject) => {
            unsubscribe = subscribeOffline(() => {
              if (!sameSession()) {
                reject(new Error('Phiên đăng nhập đã thay đổi.'));
              } else if (isOffline()) {
                const fallback = cached();
                if (fallback) resolve(fallback);
                else reject(new OfflineUnavailableError());
              }
            });
          }),
        ]);
      } finally {
        unsubscribe();
      }
    }
  } catch (error) {
    if (request.signal?.aborted || init?.signal?.aborted) {
      const fallback = allowed ? cached() : undefined;
      if (fallback) return fallback;
      throw error;
    }
    if (backendRequest && sameSession() && !isOffline()) reportBackendFailure();
    if (allowed && sameSession()) {
      const fallback = cached();
      if (fallback) return fallback;
      throw new OfflineUnavailableError();
    }
    throw error;
  }
  if (scope && !sameSession()) throw new Error('Phiên đăng nhập đã thay đổi.');
  if (result.headers.get('X-HSK-Offline') === '1') return result;
  if (backendRequest && result.status < 500) recordBackendResponse();
  if (allowed && result.status >= 500) {
    const fallback = cached();
    if (fallback) return fallback;
  }
  // A server refusal must never be replaced with previously authorized content.
  if (
    result.ok &&
    allowed &&
    scope &&
    scope === accountScope() &&
    version === getAuthSessionVersion()
  ) {
    try {
      const text = await result.clone().text();
      if (text.length < 2_000_000)
        cacheResponse(cacheKey(url), JSON.parse(text), scope);
    } catch {
      /* A cache write must not turn a successful HTTP request into a failure. */
    }
  }
  return result;
};
