export const APP_VERSION = '1.4.0';

export const GAME_SHARE_URL = 'https://tic-tac-toe-vexlyra.vercel.app/';

export const VERSION_CHECK_URL = 'https://neon-grid-master.vercel.app/version.json';

export interface VersionManifest {
  latestVersion: string;
  minSupportedVersion: string;
  downloadUrl: string;
  releaseNotes?: string;
}

/**
 * Compares two semantic version strings (e.g. "1.4.0" vs "1.10.0").
 * Returns > 0 if a > b, < 0 if a < b, 0 if equal.
 */
export function compareVersions(a: string, b: string): number {
  const partsA = String(a || '0')
    .replace(/^v/i, '')
    .split('.')
    .map((part) => parseInt(part, 10) || 0);
  const partsB = String(b || '0')
    .replace(/^v/i, '')
    .split('.')
    .map((part) => parseInt(part, 10) || 0);

  const length = Math.max(partsA.length, partsB.length);
  for (let i = 0; i < length; i += 1) {
    const numA = partsA[i] ?? 0;
    const numB = partsB[i] ?? 0;
    if (numA !== numB) {
      return numA - numB;
    }
  }
  return 0;
}
