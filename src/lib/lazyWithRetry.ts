import { lazy, type ComponentType } from 'react';

const RELOAD_GUARD_KEY = 'ngm-chunk-reloaded';

function isChunkLoadError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message || '';
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('ChunkLoadError')
  );
}

/**
 * Wraps React.lazy with an automatic retry and single-shot reload on stale
 * deployment chunk mismatches (common after PWA/Vercel redeploys).
 */
export function lazyWithRetry<T extends ComponentType<never>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      const mod = await factory();
      try {
        sessionStorage.removeItem(RELOAD_GUARD_KEY);
      } catch {
        // Ignore sessionStorage restrictions
      }
      return mod;
    } catch (firstErr) {
      // Retry once after a short delay for flaky mobile connections
      await new Promise((resolve) => setTimeout(resolve, 400));
      try {
        return await factory();
      } catch (secondErr) {
        if (
          typeof window !== 'undefined' &&
          (typeof navigator === 'undefined' || navigator.onLine !== false) &&
          isChunkLoadError(secondErr)
        ) {
          let alreadyReloaded = false;
          try {
            alreadyReloaded = sessionStorage.getItem(RELOAD_GUARD_KEY) === '1';
            if (!alreadyReloaded) {
              sessionStorage.setItem(RELOAD_GUARD_KEY, '1');
            }
          } catch {
            // Ignore storage errors
          }
          if (!alreadyReloaded) {
            window.location.reload();
            return new Promise<never>(() => {});
          }
        }
        throw secondErr;
      }
    }
  });
}
