import React, { useEffect, useState } from 'react';
import { Trophy, Brain } from 'lucide-react';
import { motion } from 'framer-motion';
import TopBar from '../game/TopBar';
import NeonButton from '../game/NeonButton';
import LevelDisplay from '../game/LevelDisplay';
import { soundSystem } from '@/lib/soundSystem';
import { getUserProgress, type UserProgress } from '@/lib/progressStore';

interface HomeScreenProps {
  coins: number;
  onPlay: () => void;
  onStore: () => void;
  onProfile: () => void;
  onLeaderboard: () => void;
  
  onBrainMaster: () => void;
  isMuted: boolean;
  onMuteToggle: () => void;
}

const HomeScreen: React.FC<HomeScreenProps> = ({ 
  coins, 
  onPlay, 
  onStore, 
  onProfile, 
  onLeaderboard,
  
  onBrainMaster,
  isMuted, 
  onMuteToggle 
}) => {
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);

  useEffect(() => {
    const loadProgress = async () => {
      const progress = await getUserProgress();
      setUserProgress(progress);
    };
    loadProgress();
  }, []);


  const handlePlay = () => {
    soundSystem.playClick();
    onPlay();
  };

  const handleLeaderboard = () => {
    soundSystem.playClick();
    onLeaderboard();
  };


  const handleBrainMaster = () => {
    soundSystem.playClick();
    onBrainMaster();
  };


  return (
    <div className="min-h-screen flex flex-col grid-lines">
      <TopBar 
        coins={coins} 
        onStoreClick={onStore} 
        onProfileClick={onProfile}
        isMuted={isMuted}
        onMuteToggle={onMuteToggle}
      />
      

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        {/* Game Logo */}
        <div className="mb-6 text-center slide-up">
          <h1 className="font-orbitron text-4xl sm:text-5xl md:text-6xl font-black mb-2">
            <span className="neon-text-cyan">TIC</span>
            <span className="text-foreground"> TAC </span>
            <span className="neon-text-pink">TOE</span>
          </h1>
          <p className="text-muted-foreground font-rajdhani text-lg tracking-widest uppercase">
            Premium Edition
          </p>
        </div>

        {/* Level Display */}
        {userProgress && (
          <motion.div 
            className="mb-6 w-full max-w-md"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <LevelDisplay compact className="mx-auto" />
          </motion.div>
        )}
        
        {/* Game Card */}
        <div className="glass-card p-8 sm:p-12 rounded-3xl neon-border-cyan float-animation max-w-md w-full scale-in">
          {/* Preview Grid */}
          <div className="grid grid-cols-3 gap-3 mb-8">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
              const symbols = ['X', null, 'O', null, 'X', null, 'O', null, 'X'];
              const symbol = symbols[i];
              
              return (
                <div
                  key={i}
                  className="aspect-square flex items-center justify-center bg-card/50 rounded-lg border border-primary/30"
                >
                  {symbol && (
                    <span
                      className="text-3xl sm:text-4xl font-orbitron font-black neon-pulse"
                      style={{
                        color: symbol === 'X' ? 'hsl(var(--primary))' : 'hsl(var(--secondary))',
                        textShadow: symbol === 'X' 
                          ? '0 0 10px hsl(var(--primary)), 0 0 20px hsl(var(--primary))' 
                          : '0 0 10px hsl(var(--secondary)), 0 0 20px hsl(var(--secondary))',
                      }}
                    >
                      {symbol}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          
          {/* Play Button */}
          <NeonButton
            onClick={handlePlay}
            variant="primary"
            size="lg"
            className="w-full text-xl"
          >
            ▶ PLAY NOW
          </NeonButton>

          {/* Brain Master Challenge Button */}
          <motion.button
            onClick={handleBrainMaster}
            className="w-full mt-4 glass-card p-3 rounded-xl flex items-center justify-center gap-2 hover:scale-105 transition-transform duration-200"
            style={{ 
              boxShadow: '0 0 15px rgba(168, 85, 247, 0.5), inset 0 0 15px rgba(168, 85, 247, 0.1)',
              border: '1px solid rgba(168, 85, 247, 0.5)'
            }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Brain className="w-5 h-5 text-purple-400" />
            <span className="font-orbitron text-sm" style={{ color: '#a855f7', textShadow: '0 0 10px rgba(168, 85, 247, 0.8)' }}>
              Brain Master Challenge
            </span>
          </motion.button>
          
          {/* Leaderboard Button */}
          <button
            onClick={handleLeaderboard}
            className="w-full mt-4 glass-card p-3 rounded-xl flex items-center justify-center gap-2 hover:scale-105 transition-transform duration-200 neon-border-pink"
          >
            <Trophy className="w-5 h-5 text-secondary" />
            <span className="font-orbitron text-sm neon-text-pink">Leaderboard</span>
          </button>
        </div>
        
        {/* Features */}
        <div className="mt-8 flex flex-wrap justify-center gap-4 text-sm text-muted-foreground slide-up">
          <span className="flex items-center gap-1">🤖 VS Computer</span>
          <span className="flex items-center gap-1">👥 VS Friend</span>
          <span className="flex items-center gap-1">🌐 Online</span>
          <span className="flex items-center gap-1">🧠 500+ Puzzles</span>
        </div>
      </div>
      
      {/* Footer */}
      <div className="text-center py-4 text-muted-foreground text-sm">
        <p>Features that are not yet working will be available soon.</p>
      </div>
    </div>
  );
};

export default HomeScreen;

