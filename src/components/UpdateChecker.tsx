import React, { useEffect, useState } from 'react';
import { Download, Sparkles } from 'lucide-react';
import {
  APP_VERSION,
  VERSION_CHECK_URL,
  compareVersions,
  type VersionManifest,
} from '@/lib/appVersion';
import { soundSystem } from '@/lib/soundSystem';

const DISMISSED_VERSION_KEY = 'vexlyra-dismissed-update-version';

function isSafeHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const UpdateChecker: React.FC = () => {
  const [updateInfo, setUpdateInfo] = useState<VersionManifest | null>(null);
  const [isRequired, setIsRequired] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    let hasChecked = false;

    const checkForUpdates = async () => {
      if (!active || hasChecked) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      try {
        const response = await fetch(`${VERSION_CHECK_URL}?t=${Date.now()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) return;

        const data = (await response.json()) as Partial<VersionManifest>;
        if (!active || !data || typeof data.latestVersion !== 'string') return;
        if (!data.downloadUrl || !isSafeHttpsUrl(data.downloadUrl)) return;

        hasChecked = true;

        const hasNewerVersion = compareVersions(data.latestVersion, APP_VERSION) > 0;
        if (!hasNewerVersion) return;

        const mustUpdate =
          typeof data.minSupportedVersion === 'string' &&
          compareVersions(APP_VERSION, data.minSupportedVersion) < 0;

        if (!mustUpdate) {
          try {
            if (sessionStorage.getItem(DISMISSED_VERSION_KEY) === data.latestVersion) {
              return;
            }
          } catch {
            // Ignore sessionStorage restrictions
          }
        }

        setIsRequired(mustUpdate);
        setUpdateInfo({
          latestVersion: data.latestVersion,
          minSupportedVersion: data.minSupportedVersion || APP_VERSION,
          downloadUrl: data.downloadUrl,
          releaseNotes: data.releaseNotes,
        });
      } catch {
        // Silently ignore offline, timeout, CORS, or JSON errors so gameplay never breaks
      } finally {
        clearTimeout(timeoutId);
      }
    };

    // Delay initial check slightly so it never competes with first-paint animations
    const initialTimer = setTimeout(() => {
      void checkForUpdates();
    }, 1800);

    const handleOnline = () => {
      void checkForUpdates();
    };
    window.addEventListener('online', handleOnline);

    return () => {
      active = false;
      clearTimeout(initialTimer);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (!updateInfo || dismissed) {
    return null;
  }

  const handleLater = () => {
    if (isRequired) return;
    soundSystem.playClick();
    try {
      sessionStorage.setItem(DISMISSED_VERSION_KEY, updateInfo.latestVersion);
    } catch {
      // Ignore sessionStorage restrictions
    }
    setDismissed(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-dialog-title"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4"
    >
      <div className="relative w-full max-w-[340px] rounded-3xl p-[1.5px] bg-gradient-to-br from-cyan-400 via-sky-500 to-pink-500 shadow-[0_0_32px_rgba(34,211,238,0.4),0_0_24px_rgba(236,72,153,0.28)]">
        <div className="rounded-[22.5px] bg-[#090d1a]/95 px-5 py-6 text-center">
          <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-cyan-500/15 border border-cyan-400/75 flex items-center justify-center shadow-[0_0_18px_rgba(34,211,238,0.45)]">
            <Sparkles className="w-6 h-6 text-cyan-300" />
          </div>

          <h2
            id="update-dialog-title"
            className="font-orbitron font-extrabold text-base sm:text-lg text-white tracking-wide"
          >
            New Update Available{' '}
            <span className="text-cyan-300">(v{updateInfo.latestVersion})</span>
          </h2>

          {updateInfo.releaseNotes && (
            <p className="mt-2.5 text-sm font-rajdhani font-medium text-slate-300 leading-relaxed">
              {updateInfo.releaseNotes}
            </p>
          )}

          <p className="mt-2 text-[11px] font-orbitron text-slate-400">
            Current version: v{APP_VERSION}
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            <a
              href={updateInfo.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => soundSystem.playClick()}
              className="w-full min-h-[46px] rounded-full px-5 flex items-center justify-center gap-2 font-orbitron font-bold text-sm tracking-wider text-white border-2 border-cyan-300/95 shadow-[0_0_20px_rgba(34,211,238,0.55),inset_0_1px_1px_rgba(255,255,255,0.6)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.97]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(103, 232, 249, 0.55) 0%, rgba(14, 165, 233, 0.5) 50%, rgba(7, 102, 145, 0.78) 100%)',
              }}
            >
              <Download className="w-4 h-4" />
              <span>Download Now</span>
            </a>

            {!isRequired && (
              <button
                type="button"
                onClick={handleLater}
                className="w-full min-h-[40px] rounded-full px-5 font-orbitron font-semibold text-xs tracking-wider text-slate-300 bg-[#0f172a]/85 border border-slate-600/60 hover:border-cyan-400/50 hover:text-white transition-colors"
              >
                Later
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpdateChecker;
