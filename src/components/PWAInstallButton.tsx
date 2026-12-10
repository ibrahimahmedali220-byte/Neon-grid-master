import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import NeonButton from './game/NeonButton';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (compact) {
      return (
        <button
          type="button"
          onClick={install}
          className="w-full glass-card p-4 rounded-2xl flex items-center gap-3 hover:scale-[1.02] transition-transform neon-border-cyan"
        >
          <Download className="w-6 h-6 text-primary" />
          <div className="text-left">
            <h3 className="font-orbitron font-bold text-foreground">Install App</h3>
            <p className="text-xs text-muted-foreground">Play fullscreen &amp; offline</p>
          </div>
        </button>
      );
    }

    return (
      <div className="glass-card p-6 rounded-2xl neon-border-cyan scale-in">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Smartphone className="w-7 h-7 text-primary shrink-0" />
            <div>
              <h3 className="font-orbitron font-bold text-foreground">Install App</h3>
              <p className="text-xs text-muted-foreground">Add to home screen for fullscreen offline play</p>
            </div>
          </div>
          <NeonButton onClick={install} variant="primary" size="sm">
            Install
          </NeonButton>
        </div>
      </div>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full glass-card p-4 rounded-2xl flex items-center gap-3 hover:scale-[1.02] transition-transform neon-border-cyan"
        >
          <Smartphone className="w-6 h-6 text-primary shrink-0" />
          <div className="text-left">
            <h3 className="font-orbitron font-bold text-foreground">Install on iPhone / iPad</h3>
            <p className="text-xs text-muted-foreground">Add to Home Screen for app experience</p>
          </div>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
            <div className="glass-card w-full max-w-sm rounded-2xl p-6 neon-border-cyan relative">
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-orbitron text-lg font-bold neon-text-cyan mb-3">Install on iOS</h3>
              <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside mb-5">
                <li>Tap the <strong className="text-foreground">Share</strong> button in Safari.</li>
                <li>Scroll down and tap <strong className="text-foreground">Add to Home Screen</strong>.</li>
                <li>Tap <strong className="text-foreground">Add</strong> to launch fullscreen anytime.</li>
              </ol>
              <NeonButton onClick={() => setShowIOSGuide(false)} variant="primary" size="sm" className="w-full">
                Got it
              </NeonButton>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export default PWAInstallButton;
