import { afterEach, describe, expect, it, vi } from 'vitest';
import { shareOrCopyUrl } from '../shareUrl';

const data = {
  title: 'Estación A · Precios de combustible',
  text: 'Consulta el precio y el horario de Estación A.',
  url: 'https://example.com/?ccaa=01&station=001',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('shareOrCopyUrl', () => {
  it('uses the native share API when it succeeds', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const writeClipboard = vi.fn().mockResolvedValue(undefined);

    await expect(
      shareOrCopyUrl(data, { share, writeClipboard }),
    ).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith(data);
    expect(writeClipboard).not.toHaveBeenCalled();
  });

  it('returns cancelled without falling back when share is aborted', async () => {
    const abortError = Object.assign(new Error('Aborted'), {
      name: 'AbortError',
    });
    const share = vi.fn().mockRejectedValue(abortError);
    const writeClipboard = vi.fn().mockResolvedValue(undefined);

    await expect(
      shareOrCopyUrl(data, { share, writeClipboard }),
    ).resolves.toBe('cancelled');
    expect(writeClipboard).not.toHaveBeenCalled();
  });

  it('falls back to the clipboard when share fails for another reason', async () => {
    const share = vi.fn().mockRejectedValue(new Error('Not supported'));
    const writeClipboard = vi.fn().mockResolvedValue(undefined);

    await expect(
      shareOrCopyUrl(data, { share, writeClipboard }),
    ).resolves.toBe('copied');
    expect(writeClipboard).toHaveBeenCalledWith(data.url);
  });

  it('copies the URL when navigator.share is unavailable', async () => {
    const writeClipboard = vi.fn().mockResolvedValue(undefined);

    await expect(
      shareOrCopyUrl(data, { share: null, writeClipboard }),
    ).resolves.toBe('copied');
    expect(writeClipboard).toHaveBeenCalledWith(data.url);
  });

  it('returns an error when both share and clipboard fail', async () => {
    const share = vi.fn().mockRejectedValue(new Error('Share failed'));
    const writeClipboard = vi.fn().mockRejectedValue(new Error('Denied'));

    await expect(
      shareOrCopyUrl(data, { share, writeClipboard }),
    ).resolves.toBe('error');
  });

  it('returns an error when no share mechanism exists', async () => {
    await expect(
      shareOrCopyUrl(data, { share: null, writeClipboard: null }),
    ).resolves.toBe('error');
  });

  it('does not throw when navigator is missing', async () => {
    vi.stubGlobal('navigator', undefined);

    await expect(shareOrCopyUrl(data)).resolves.toBe('error');
  });
});
