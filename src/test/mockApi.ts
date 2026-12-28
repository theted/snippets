/**
 * Stands in for `utils/api` in component tests. Lists go through `get`, like an API
 * without paging, so a test only has to say what `get` returns. Usage:
 *
 *   vi.mock('../utils/api', async () => (await import('../test/mockApi')).createMockApi());
 */
export const createMockApi = () => {
  const get = vi.fn();

  return {
    get,
    getList: vi.fn(async (path: string) => ({ items: await get(path), total: null, nextCursor: null })),
    post: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
};
