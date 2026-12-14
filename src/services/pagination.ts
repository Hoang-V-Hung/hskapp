export type ListQuery = {
  hskLevel?: number;
  limit?: number;
  page?: number;
  search?: string;
};

export type PaginatedResponse<T> = {
  data: T[];
  limit: number;
  page: number;
  total: number;
  totalPages: number;
};

export function listSearchParameters(
  query?: { skill?: string; topic?: string } & ListQuery,
  filters: readonly ('skill' | 'topic')[] = [],
) {
  const parameters: Record<string, number | string> = {};
  if (query?.page) parameters.page = query.page;
  if (query?.limit) parameters.limit = query.limit;
  if (query?.skill && filters.includes('skill')) parameters.skill = query.skill;
  if (query?.hskLevel) parameters.hskLevel = query.hskLevel;
  if (query?.topic && filters.includes('topic')) parameters.topic = query.topic;
  if (query?.search) parameters.search = query.search;
  return parameters;
}

const pageSize = 100;
export async function loadAllPages<T>(
  fetchPage: (page: {
    limit: number;
    page: number;
  }) => Promise<PaginatedResponse<T>>,
) {
  const items: T[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const response = await fetchPage({ limit: pageSize, page });
    items.push(...response.data);
    totalPages = response.totalPages;
    page += 1;
  } while (page <= totalPages);
  return items;
}
