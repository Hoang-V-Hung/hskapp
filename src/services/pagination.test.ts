import { listSearchParameters, loadAllPages } from './pagination';

test('limits filters to the requested list and skips empty query values', () => {
  const query = {
    hskLevel: 2,
    limit: 100,
    page: 1,
    search: '',
    skill: 'LISTENING',
    topic: 'L1',
  };
  expect(listSearchParameters(query)).toEqual({
    hskLevel: 2,
    limit: 100,
    page: 1,
  });
  expect(listSearchParameters(query, ['topic'])).toEqual({
    hskLevel: 2,
    limit: 100,
    page: 1,
    topic: 'L1',
  });
  expect(listSearchParameters(query, ['skill', 'topic'])).toMatchObject({
    skill: 'LISTENING',
    topic: 'L1',
  });
  expect(listSearchParameters()).toEqual({});
});

test('collects all pages in source order and respects the last page', async () => {
  const load = jest.fn(({ limit, page }: { limit: number; page: number }) =>
    Promise.resolve({ data: [page], limit, page, total: 201, totalPages: 3 }),
  );
  await expect(loadAllPages(load)).resolves.toEqual([1, 2, 3]);
  expect(load).toHaveBeenCalledTimes(3);
  expect(load).toHaveBeenLastCalledWith({ limit: 100, page: 3 });
});
