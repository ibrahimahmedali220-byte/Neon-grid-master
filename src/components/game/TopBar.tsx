import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Music, Check, ShoppingCart, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { soundSystem } from '@/lib/soundSystem';
import { backgroundMusic, MUSIC_TRACKS, type MusicTrack } from '@/lib/backgroundMusic';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { getOrCreateProfile, type Profile } from '@/lib/socialStore';
import { getGameState } from '@/lib/gameStore';

interface TopBarProps {
  coins: number;
  score?: number;
  onStoreClick: () => void;
  onProfileClick: () => void;
  onLeaderboardClick?: () => void;
  isMuted: boolean;
  onMuteToggle: () => void;
}

const TopBar: React.FC<TopBarProps> = ({
  coins,
  score,
  onStoreClick,
  onProfileClick,
  onLeaderboardClick,
  isMuted,
  onMuteToggle,
}) => {
  const [isMusicPlaying, setIsMusicPlaying] = useState(!backgroundMusic.getMuted());
  const [musicVolume, setMusicVolume] = useState(backgroundMusic.getVolume());
  const [showMusicPanel, setShowMusicPanel] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<MusicTrack>(backgroundMusic.getCurrentTrack());
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const musicMenuRef = useRef<HTMLDivElement>(null);

  const localState = getGameState();
  const displayScore = typeof score === 'number' ? score : localState.rankPoints;

  useEffect(() => {
    const loadProfile = async () => {
      const profile = await getOrCreateProfile();
      setUserProfile(profile);
    };
    loadProfile();
  }, []);

  // Initialize music on first user interaction
  useEffect(() => {
    const initMusic = async () => {
      if (!isInitialized) {
        await backgroundMusic.initialize();
        setIsInitialized(true);
        setIsMusicPlaying(!backgroundMusic.getMuted());
      }
    };

    const handleInteraction = () => {
      initMusic();
      document.removeEventListener('click', handleInteraction);
      document.removeEventListener('touchstart', handleInteraction);
    };

    document.addEventListener('click', handleInteraction);
    document.addEventListener('touchstart', handleInteraction);

    return () => {
      document.removeEventListener('click', handleInteraction);
      document.removeEventListener('touchstart', handleInteraction);
    };
  }, [isInitialized]);

  // Close music popover when clicking outside
  useEffect(() => {
    if (!showMusicPanel) return;
    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (musicMenuRef.current && !musicMenuRef.current.contains(event.target as Node)) {
        setShowMusicPanel(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [showMusicPanel]);

  const handleStoreClick = () => {
    soundSystem.playClick();
    onStoreClick();
  };

  const handleProfileClick = () => {
    soundSystem.playClick();
    onProfileClick();
  };

  const handleLeaderboardClick = () => {
    if (!onLeaderboardClick) return;
    soundSystem.playClick();
    onLeaderboardClick();
  };

  const handleMuteToggle = () => {
    onMuteToggle();
  };

  const handleMusicToggle = () => {
    const newState = backgroundMusic.toggle();
    setIsMusicPlaying(newState);
    soundSystem.playClick();
  };

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    setMusicVolume(newVolume);
    backgroundMusic.setVolume(newVolume);
  };

  const handleTrackChange = async (trackId: string) => {
    await backgroundMusic.setTrack(trackId);
    setCurrentTrack(backgroundMusic.getCurrentTrack());
    soundSystem.playClick();
  };

  return (
    <header className="relative z-30 flex items-center justify-between px-2.5 sm:px-5 pt-2.5 sm:pt-4 pb-1 gap-1.5 max-w-2xl w-full mx-auto">
      {/* Left Cluster: Shop + Music + SFX */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Store Circular Neon Button */}
        <button
          onClick={handleStoreClick}
          className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center bg-[#0a1428]/85 border-[1.5px] border-cyan-400/90 text-cyan-300 transition-transform duration-150 active:scale-95 hover:scale-105 shadow-[0_0_12px_rgba(34,211,238,0.45),inset_0_0_10px_rgba(34,211,238,0.18)]"
          aria-label="Store"
        >
          <ShoppingCart className="w-[18px] h-[18px] sm:w-5 sm:h-5 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)]" />
        </button>

        {/* Music Control Circular Neon Button + Dropdown */}
        <div className="relative" ref={musicMenuRef}>
          <button
            onClick={() => {
              soundSystem.playClick();
              setShowMusicPanel((prev) => !prev);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              handleMusicToggle();
            }}
            className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 hover:scale-105 border-[1.5px] ${
              isMusicPlaying
                ? 'bg-[#0a1a2e]/90 border-cyan-400/90 text-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.5),inset_0_0_10px_rgba(34,211,238,0.2)]'
                : 'bg-[#0b1120]/80 border-slate-600/70 text-slate-400'
            }`}
            aria-label={isMusicPlaying ? 'Music settings (Music On)' : 'Music settings (Music Off)'}
            aria-expanded={showMusicPanel}
          >
            <Music className="w-[18px] h-[18px] sm:w-5 sm:h-5 drop-shadow-[0_0_6px_rgba(34,211,238,0.75)]" />
            {isMusicPlaying && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#22d3ee]"
              />
            )}
          </button>

          {/* Music Volume & Track Panel */}
          <AnimatePresence>
            {showMusicPanel && (
              <motion.div
                className="absolute top-full left-0 mt-2 bg-[#0a1224]/95 border border-cyan-400/50 rounded-2xl p-3 min-w-[195px] z-50 shadow-[0_12px_32px_rgba(0,0,0,0.75),0_0_20px_rgba(34,211,238,0.28)]"
                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.95 }}
                transition={{ duration: 0.16 }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Music className="w-3.5 h-3.5 text-cyan-300" />
                  <span className="font-orbitron text-[10px] text-cyan-300 uppercase tracking-wider">
                    Music Volume
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Slider
                    value={[musicVolume]}
                    onValueChange={handleVolumeChange}
                    max={1}
                    step={0.01}
                    className="flex-1"
                  />
                  <span className="text-[10px] text-cyan-300 font-orbitron min-w-[30px] text-right tabular-nums">
                    {Math.round(musicVolume * 100)}%
                  </span>
                </div>
                <div className="mt-2.5 pt-2 border-t border-cyan-500/20">
                  <button
                    onClick={handleMusicToggle}
                    className={`w-full text-[10px] font-orbitron py-1.5 rounded-lg transition-colors ${
                      isMusicPlaying
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                        : 'bg-slate-800/80 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {isMusicPlaying ? '🎵 Music ON' : '🔇 Music OFF'}
                  </button>
                </div>

                {/* Track Selection */}
                <div className="mt-2.5 pt-2 border-t border-cyan-500/20">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="font-orbitron text-[10px] text-slate-400 uppercase tracking-wider">
                      Select Track
                    </span>
                  </div>
                  <ScrollArea className="max-h-24">
                    <div className="space-y-1">
                      {MUSIC_TRACKS.map((track) => (
                        <button
                          key={track.id}
                          onClick={() => handleTrackChange(track.id)}
                          className={`w-full text-left text-[10px] font-orbitron py-1.5 px-2 rounded-lg transition-colors flex items-center justify-between ${
                            currentTrack.id === track.id
                              ? 'bg-pink-500/25 text-pink-200 border border-pink-400/40'
                              : 'hover:bg-slate-800/70 text-slate-200'
                          }`}
                        >
                          <span className="truncate">{track.name}</span>
                          {currentTrack.id === track.id && (
                            <Check className="w-3 h-3 text-pink-300 flex-shrink-0 ml-1" />
                          )}
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* SFX Mute Circular Neon Button */}
        <button
          onClick={handleMuteToggle}
          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 hover:scale-105 border-[1.5px] ${
            !isMuted
              ? 'bg-[#0a1428]/85 border-cyan-400/80 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.4),inset_0_0_8px_rgba(34,211,238,0.16)]'
              : 'bg-[#0b1120]/80 border-slate-600/70 text-slate-400'
          }`}
          aria-label={isMuted ? 'Unmute SFX' : 'Mute SFX'}
        >
          {isMuted ? (
            <VolumeX className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
          ) : (
            <Volume2 className="w-[18px] h-[18px] sm:w-5 sm:h-5 drop-shadow-[0_0_6px_rgba(34,211,238,0.75)]" />
          )}
        </button>
      </div>

      {/* Right Cluster: Coins Pill + Trophy/Score Pill + Profile Circle */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Golden Glowing Coin Counter Badge */}
        <button
          onClick={handleStoreClick}
          className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-full flex items-center gap-1.5 bg-gradient-to-b from-[#2b200a]/90 to-[#161005]/95 border-[1.5px] border-amber-400/90 shadow-[0_0_14px_rgba(245,158,11,0.42),inset_0_0_10px_rgba(245,158,11,0.2)] transition-transform duration-150 active:scale-95 hover:scale-105"
          aria-label={`Coins: ${coins}. Open store`}
        >
          <span
            aria-hidden="true"
            className="w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 border border-yellow-100/80 flex items-center justify-center text-[9px] font-black text-amber-950 shadow-[0_0_6px_rgba(251,191,36,0.9)] flex-shrink-0"
          >
            $
          </span>
          <span className="font-orbitron font-bold text-xs sm:text-sm text-amber-200 tabular-nums leading-none">
            {coins.toLocaleString()}
          </span>
        </button>

        {/* Cyan Glowing Trophy / Score Badge */}
        <button
          onClick={handleLeaderboardClick}
          className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-full flex items-center gap-1.5 bg-gradient-to-b from-[#0a1d34]/90 to-[#061122]/95 border-[1.5px] border-cyan-400/85 shadow-[0_0_14px_rgba(34,211,238,0.4),inset_0_0_10px_rgba(34,211,238,0.16)] transition-transform duration-150 active:scale-95 hover:scale-105"
          aria-label={`Rank score: ${displayScore}. Open leaderboard`}
        >
          <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.85)] flex-shrink-0" />
          <span className="font-orbitron font-bold text-xs sm:text-sm text-amber-100 tabular-nums leading-none">
            {displayScore.toLocaleString()}
          </span>
        </button>

        {/* Profile Circular Neon Gradient Ring Button */}
        <button
          onClick={handleProfileClick}
          className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full p-[2px] bg-gradient-to-br from-cyan-400 via-indigo-400 to-pink-500 shadow-[0_0_14px_rgba(236,72,153,0.48),0_0_12px_rgba(34,211,238,0.35)] transition-transform duration-150 active:scale-95 hover:scale-105 flex-shrink-0"
          aria-label="Profile"
        >
          <Avatar className="w-full h-full bg-[#0a1224]">
            {userProfile?.avatar_url ? (
              <AvatarImage src={userProfile.avatar_url} alt="Player avatar" />
            ) : null}
            <AvatarFallback className="bg-gradient-to-b from-[#132042] to-[#0b1024] text-cyan-200 text-base">
              {localState.selectedAvatar || '👤'}
            </AvatarFallback>
          </Avatar>
        </button>
      </div>
    </header>
  );
};

export default TopBar;
