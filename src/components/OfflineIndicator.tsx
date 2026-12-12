import React, { useEffect, useRef, useState } from 'react';
import { WifiOff, Wifi, Loader2 } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/usePWAInstall';

const ONLINE_SCREENS = new Set([
  'online-lobby',
  'online-game',
  'challenge-board',
  'challenge-game',
]);

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [activeScreen, setActiveScreen] = useState<string>(() =>
    typeof document !== 'undefined' ? document.body.dataset.screen || 'home' : 'home'
  );
  const [showReconnected, setShowReconnected] = useState(false);
  const [showOfflineNotice, setShowOfflineNotice] = useState(false);
  const wasOfflineRef = useRef(!isOnline);

  // Track which screen is active so Online mode shows "Reconnecting..." while offline modes play uninterrupted
  useEffect(() => {
    const handleScreenChange = (event: Event) => {
      const custom = event as CustomEvent<string>;
      if (typeof custom.detail === 'string') {
        setActiveScreen(custom.detail);
      }
    };
    window.addEventListener('vexlyra:screenchange', handleScreenChange);
    return () => window.removeEventListener('vexlyra:screenchange', handleScreenChange);
  }, []);

  const isInOnlineMode = ONLINE_SCREENS.has(activeScreen);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    if (!isOnline) {
      wasOfflineRef.current = true;
      setShowReconnected(false);
      setShowOfflineNotice(true);
      // In local/offline modes (VS Computer, Infinity, VS Friend, Puzzles), auto-hide the subtle pill so gameplay stays completely uninterrupted
      if (!isInOnlineMode) {
        timer = setTimeout(() => {
          setShowOfflineNotice(false);
        }, 3500);
      }
    } else if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      setShowOfflineNotice(false);
      setShowReconnected(true);
      timer = setTimeout(() => {
        setShowReconnected(false);
      }, 2400);
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [isOnline, isInOnlineMode]);

  // Brief dark confirmation toast when reconnected
  if (showReconnected) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 rounded-full bg-[#090a0f]/95 border border-cyan-400/80 px-4 py-2 text-xs font-orbitron text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.35)] pointer-events-none"
      >
        <Wifi className="w-3.5 h-3.5 text-cyan-300" />
        <span>Back Online</span>
      </div>
    );
  }

  // Online mode offline/reconnecting toast (dark theme, never white screen)
  if (!isOnline && isInOnlineMode) {
    return (
      <div
        role="status"
        aria-live="assertive"
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2.5 rounded-full bg-[#090a0f]/95 border border-pink-400/80 px-4 py-2 text-xs font-orbitron text-pink-100 shadow-[0_0_22px_rgba(236,72,153,0.4)]"
      >
        <Loader2 className="w-3.5 h-3.5 text-cyan-300 animate-spin flex-shrink-0" />
        <span>Reconnecting...</span>
      </div>
    );
  }

  // Subtle non-blocking notice for offline modes (auto-dismissed after 3.5s)
  if (!isOnline && showOfflineNotice) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 rounded-full bg-[#090a0f]/92 border border-amber-400/60 px-3.5 py-1.5 text-[11px] font-orbitron text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.25)] pointer-events-none whitespace-nowrap"
      >
        <WifiOff className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
        <span>Offline — Local Play Active</span>
      </div>
    );
  }

  return null;
};

export default OfflineIndicator;
