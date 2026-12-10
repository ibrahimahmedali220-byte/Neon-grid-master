import React from 'react';
import { motion } from 'framer-motion';
import NeonButton from '../game/NeonButton';
import LevelDisplay from '../game/LevelDisplay';
import WalletDisplay from '../game/WalletDisplay';
import { ArrowLeft, Star } from 'lucide-react';

export type GameMode = 'computer' | 'friend' | 'online';

interface ModeSelectScreenProps {
  onSelectMode: (mode: GameMode) => void;
  onBack: () => void;
}

const ModeSelectScreen: React.FC<ModeSelectScreenProps> = ({ onSelectMode, onBack }) => {
  const modes = [
    { id: 'computer' as GameMode, icon: '🤖', title: 'VS Computer', desc: 'Challenge our AI' },
    { id: 'friend' as GameMode, icon: '👥', title: 'VS Friend', desc: 'Play offline together' },
    { id: 'online' as GameMode, icon: '🌐', title: 'Online Friends', desc: 'Play with anyone' },
  ];
  
  return (
    <div className="min-h-screen flex flex-col grid-lines">
      {/* Header */}
      <div className="p-4 flex items-center justify-between">
        <button
          onClick={onBack}
          className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 neon-border-cyan"
        >
          <ArrowLeft className="w-6 h-6 text-primary" />
        </button>
        
        {/* Level & Wallet Display */}
        <div className="flex items-center gap-3">
          <LevelDisplay compact />
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <h2 className="font-orbitron text-3xl sm:text-4xl font-bold mb-2 neon-text-cyan slide-up">
          Select Mode
        </h2>
        <p className="text-muted-foreground mb-8 slide-up">Choose how you want to play</p>

        {/* Full Level Display */}
        <motion.div 
          className="w-full max-w-md mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <LevelDisplay />
        </motion.div>
        
        <div className="flex flex-col gap-6 w-full max-w-md">
          {modes.map((mode, index) => (
            <motion.button
              key={mode.id}
              onClick={() => onSelectMode(mode.id)}
              className="glass-card p-6 rounded-2xl flex items-center gap-6 hover:scale-105 transition-all duration-300 neon-border-cyan hover:shadow-neon"
              initial={{ x: -50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02 }}
            >
              <span className="text-5xl">{mode.icon}</span>
              <div className="text-left flex-1">
                <h3 className="font-orbitron text-xl font-bold text-foreground">{mode.title}</h3>
                <p className="text-muted-foreground">{mode.desc}</p>
              </div>
              {mode.id === 'online' && (
                <div className="flex items-center gap-1 bg-accent/20 px-2 py-1 rounded-full">
                  <Star className="w-4 h-4 text-accent fill-accent" />
                  <span className="text-xs font-orbitron text-accent">Coin Battles!</span>
                </div>
              )}
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ModeSelectScreen;
