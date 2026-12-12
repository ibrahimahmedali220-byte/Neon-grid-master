import React, { useState, useEffect } from 'react';
 import { Volume2, VolumeX, Music, ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CoinDisplay from './CoinDisplay';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { soundSystem } from '@/lib/soundSystem';
 import { backgroundMusic, MUSIC_TRACKS, type MusicTrack } from '@/lib/backgroundMusic';
import { Slider } from '@/components/ui/slider';
 import { ScrollArea } from '@/components/ui/scroll-area';
import { getOrCreateProfile, type Profile } from '@/lib/socialStore';
import { getGameState } from '@/lib/gameStore';

interface TopBarProps {
  coins: number;
  onStoreClick: () => void;
  onProfileClick: () => void;
  isMuted: boolean;
  onMuteToggle: () => void;
}

const TopBar: React.FC<TopBarProps> = ({ coins, onStoreClick, onProfileClick, isMuted, onMuteToggle }) => {
  const [isMusicPlaying, setIsMusicPlaying] = useState(!backgroundMusic.getMuted());
  const [musicVolume, setMusicVolume] = useState(backgroundMusic.getVolume());
  const [showMusicPanel, setShowMusicPanel] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
   const [currentTrack, setCurrentTrack] = useState<MusicTrack>(backgroundMusic.getCurrentTrack());
  const [userProfile, setUserProfile] = useState<Profile | null>(null);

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

  const handleStoreClick = () => {
    soundSystem.playClick();
    onStoreClick();
  };

  const handleProfileClick = () => {
    soundSystem.playClick();
    onProfileClick();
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
    <header className="flex items-center justify-between p-3 sm:p-4 gap-2">
      {/* Store Button */}
      <button
        onClick={handleStoreClick}
        className="glass-card min-w-[48px] min-h-[48px] p-2.5 sm:p-3 rounded-xl flex items-center justify-center hover:scale-110 transition-transform duration-200 neon-border-cyan"
        aria-label="Store"
      >
        <span className="text-2xl leading-none">🛒</span>
      </button>
      
      {/* Center - Sound Controls & Coins */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Music Control with Dropdown */}
        <div className="relative">
          <motion.button
            onClick={() => setShowMusicPanel((prev) => !prev)}
            onContextMenu={(e) => {
              e.preventDefault();
              handleMusicToggle();
            }}
            className={`relative min-w-[48px] min-h-[48px] p-2.5 rounded-lg backdrop-blur-sm border flex items-center justify-center transition-all ${
              isMusicPlaying
                ? 'bg-primary/20 border-primary'
                : 'glass-card border-border'
            }`}
            style={{
              boxShadow: isMusicPlaying
                ? '0 0 15px hsl(180 100% 50% / 0.5), inset 0 0 10px hsl(180 100% 50% / 0.2)'
                : 'none',
            }}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            animate={
              isMusicPlaying
                ? {
                    boxShadow: [
                      '0 0 15px hsl(180 100% 50% / 0.5)',
                      '0 0 25px hsl(180 100% 50% / 0.7)',
                      '0 0 15px hsl(180 100% 50% / 0.5)',
                    ],
                  }
                : {}
            }
            transition={
              isMusicPlaying
                ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.2 }
            }
            aria-label={isMusicPlaying ? "Music settings (Music On)" : "Music settings (Music Off)"}
            aria-expanded={showMusicPanel}
          >
            {/* Animated rings when playing */}
            {isMusicPlaying && (
              <motion.div
                className="absolute inset-0 rounded-lg border border-primary/40"
                animate={{
                  scale: [1, 1.2],
                  opacity: [0.5, 0],
                }}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                  ease: 'easeOut',
                }}
              />
            )}
            <Music className={`w-5 h-5 relative z-10 ${isMusicPlaying ? 'text-primary' : 'text-muted-foreground'}`} />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 -right-1 p-0.5 rounded-full bg-card border border-border"
            >
              <ChevronDown className={`w-3 h-3 text-muted-foreground transition-transform ${showMusicPanel ? 'rotate-180' : ''}`} />
            </span>
          </motion.button>

          {/* Music Volume Panel */}
          <AnimatePresence>
            {showMusicPanel && (
              <motion.div
                className="absolute top-full left-1/2 -translate-x-1/2 mt-2 glass-card rounded-xl p-3 min-w-[160px] z-50"
                initial={{ opacity: 0, y: -10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.9 }}
                style={{
                  boxShadow: '0 0 20px hsl(var(--primary) / 0.3)',
                }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Music className="w-3 h-3 text-primary" />
                  <span className="font-orbitron text-[10px] neon-text-cyan uppercase">Music Volume</span>
                </div>
                <div className="flex items-center gap-2">
                  <Slider
                    value={[musicVolume]}
                    onValueChange={handleVolumeChange}
                    max={1}
                    step={0.01}
                    className="flex-1"
                  />
                  <span className="text-[10px] text-primary font-orbitron min-w-[30px] text-right">
                    {Math.round(musicVolume * 100)}%
                  </span>
                </div>
                <div className="mt-2 pt-2 border-t border-border/50">
                  <button
                    onClick={handleMusicToggle}
                    className={`w-full text-[10px] font-orbitron py-1.5 rounded-lg transition-colors ${
                      isMusicPlaying 
                        ? 'bg-primary/20 text-primary' 
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {isMusicPlaying ? '🎵 Music ON' : '🔇 Music OFF'}
                  </button>
                </div>
                 
                 {/* Track Selection */}
                 <div className="mt-2 pt-2 border-t border-border/50">
                   <div className="flex items-center gap-2 mb-2">
                     <span className="font-orbitron text-[10px] text-muted-foreground uppercase">Select Ringtone</span>
                   </div>
                   <ScrollArea className="max-h-24">
                     <div className="space-y-1">
                       {MUSIC_TRACKS.map((track) => (
                         <button
                           key={track.id}
                           onClick={() => handleTrackChange(track.id)}
                           className={`w-full text-left text-[10px] font-orbitron py-1.5 px-2 rounded-lg transition-colors flex items-center justify-between ${
                             currentTrack.id === track.id
                               ? 'bg-secondary/30 text-secondary'
                               : 'hover:bg-muted/50 text-foreground'
                           }`}
                         >
                           <span className="truncate">{track.name}</span>
                           {currentTrack.id === track.id && (
                             <Check className="w-3 h-3 text-secondary flex-shrink-0 ml-1" />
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

        {/* SFX Mute Toggle */}
        <button
          onClick={handleMuteToggle}
          className="glass-card min-w-[48px] min-h-[48px] p-2.5 rounded-lg flex items-center justify-center hover:scale-110 transition-transform duration-200"
          aria-label={isMuted ? "Unmute SFX" : "Mute SFX"}
        >
          {isMuted ? (
            <VolumeX className="w-5 h-5 text-muted-foreground" />
          ) : (
            <Volume2 className="w-5 h-5 text-primary" />
          )}
        </button>

        <CoinDisplay coins={coins} />
      </div>
      
      {/* Profile Button */}
      <button
        onClick={handleProfileClick}
        className="min-w-[48px] min-h-[48px] flex items-center justify-center hover:scale-110 transition-transform duration-200"
        aria-label="Profile"
      >
        <Avatar className="w-11 h-11 border-2 border-secondary/50">
          {userProfile?.avatar_url ? (
            <AvatarImage src={userProfile.avatar_url} alt="Player avatar" />
          ) : null}
          <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-lg">
            {getGameState().selectedAvatar || '👤'}
          </AvatarFallback>
        </Avatar>
      </button>
    </header>
  );
};

export default TopBar;
