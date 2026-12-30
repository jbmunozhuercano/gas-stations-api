export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'error';

export interface ShareDataInput {
  title: string;
  text: string;
  url: string;
}

export interface ShareDeps {
  share?: ((data: ShareData) => Promise<void>) | null;
  writeClipboard?: ((text: string) => Promise<void>) | null;
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

function resolveShare(
  deps: ShareDeps | undefined,
): ((data: ShareData) => Promise<void>) | null {
  if (deps && 'share' in deps) return deps.share ?? null;
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return null;
  }
  return navigator.share.bind(navigator);
}

function resolveClipboard(
  deps: ShareDeps | undefined,
): ((text: string) => Promise<void>) | null {
  if (deps && 'writeClipboard' in deps) return deps.writeClipboard ?? null;
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.writeText !== 'function'
  ) {
    return null;
  }
  return navigator.clipboard.writeText.bind(navigator.clipboard);
}

export async function shareOrCopyUrl(
  data: ShareDataInput,
  deps?: ShareDeps,
): Promise<ShareResult> {
  const share = resolveShare(deps);

  if (share) {
    try {
      await share(data);
      return 'shared';
    } catch (error) {
      if (isAbortError(error)) return 'cancelled';
    }
  }

  const writeClipboard = resolveClipboard(deps);
  if (!writeClipboard) return 'error';

  try {
    await writeClipboard(data.url);
    return 'copied';
  } catch {
    return 'error';
  }
}
