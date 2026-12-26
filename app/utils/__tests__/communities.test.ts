import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { clearCommunitiesCache, loadCommunities } from '../communities';

const communities = [{ IDCCAA: '01', CCAA: 'Andalucía' }];

describe('communities', () => {
  beforeEach(() => {
    clearCommunitiesCache();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('fetches communities and caches the result', async () => {
    const fetchMock = vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(communities),
    } as Response);

    await expect(loadCommunities()).resolves.toEqual(communities);
    await expect(loadCommunities()).resolves.toEqual(communities);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('deduplicates concurrent requests', async () => {
    const fetchMock = vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(communities),
    } as Response);

    const [a, b] = await Promise.all([loadCommunities(), loadCommunities()]);
    expect(a).toEqual(communities);
    expect(b).toEqual(communities);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects on HTTP error and allows retry', async () => {
    const fetchMock = vi
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 503 } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(communities),
      } as Response);

    await expect(loadCommunities()).rejects.toThrow('HTTP 503');
    await expect(loadCommunities()).resolves.toEqual(communities);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('returns an empty array if API response is not an array', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({}),
    } as Response);

    await expect(loadCommunities()).resolves.toEqual([]);
  });

  it('aborts and reports a timeout after 10 seconds', async () => {
    vi.useFakeTimers();
    vi.spyOn(global, 'fetch').mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );

    const promise = loadCommunities();
    const assertion = expect(promise).rejects.toThrow(
      'La carga de comunidades ha tardado demasiado',
    );
    await vi.advanceTimersByTimeAsync(10_000);
    await assertion;
  });
});
