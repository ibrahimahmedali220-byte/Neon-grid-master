import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import NeonButton from './NeonButton';
import { Coins, Share2, Check } from 'lucide-react';
import { getGameState } from '@/lib/gameStore';
import { shareOrDownloadVictoryCard } from './VictoryShareCard';
import { toast } from 'sonner';

interface ResultPopupProps {
  result: 'win' | 'loss' | 'draw';
  opponent?: 'computer' | 'friend' | 'online' | 'infinity';
  modeLabel?: string;
  winner?: 'X' | 'O';
  onNewGame: () => void;
  onHome: () => void;
  coinsWon?: number;
  isChallengeMatch?: boolean;
}

const ResultPopup: React.FC<ResultPopupProps> = ({
  result,
  opponent = 'computer',
  modeLabel,
  winner,
  onNewGame,
  onHome,
  coinsWon = 0,
  isChallengeMatch = false,
}) => {
  const [sharing, setSharing] = useState(false);
  const [sharedDone, setSharedDone] = useState(false);

  const handleShareVictory = async () => {
    setSharing(true);
    const state = getGameState();
    const outcome = await shareOrDownloadVictoryCard({
      playerName: state.userName,
      modeLabel:
        modeLabel ||
        (opponent === 'online'
          ? 'Online Battle'
          : opponent === 'infinity'
            ? 'Infinity Bolt'
            : opponent === 'friend'
              ? 'VS Friend'
              : 'VS Computer'),
      winStreak: Math.max(1, state.currentWinStreak),
      rankPoints: state.rankPoints,
      referralCode: state.referralCode,
      coinsWon: isChallengeMatch ? coinsWon : 0,
    });
    setSharing(false);

    if (outcome === 'shared') {
      setSharedDone(true);
      toast.success('Victory card ready to share!');
    } else if (outcome === 'downloaded') {
      setSharedDone(true);
      toast.success('Victory card downloaded & invite text copied!');
    } else {
      toast.error('Could not create share card');
    }
  };

  const getResultContent = () => {
    if (result === 'draw') {
      return {
        emoji: '🤝',
        title: "It's a Draw!",
        subtitle: isChallengeMatch ? 'Entry fees refunded!' : 'Great match!',
        color: 'text-accent',
      };
    }
    
    if (result === 'win') {
      return {
        emoji: '🎉🏆',
        title: 'You Win!',
        subtitle: isChallengeMatch ? `You won ${coinsWon} coins!` : '+5 coins earned!',
        color: 'neon-text-cyan',
      };
    }
    
    // Loss
    const opponentName = opponent === 'computer' ? 'Computer' : opponent === 'friend' ? 'Friend' : 'Opponent';
    return {
      emoji: opponent === 'computer' ? '🤖🏆' : '🧑🏆',
      title: `${opponentName} Wins!`,
      subtitle: 'Better luck next time!',
      color: 'neon-text-pink',
    };
  };
  
  const content = getResultContent();
  const primaryButtonLabel = isChallengeMatch
    ? 'Back to Lobby'
    : opponent === 'online'
      ? 'Rematch 🔄'
      : 'Play Again';
  
  return (
    <motion.div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/90 sm:bg-background/80 sm:backdrop-blur-sm will-change-[opacity]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
    >
      <motion.div 
        className="glass-card !backdrop-blur-none sm:!backdrop-blur-[20px] !bg-[#0d0d1a]/95 sm:!bg-[var(--glass-bg)] rounded-3xl p-6 sm:p-12 text-center max-w-md w-full neon-border-cyan will-change-transform"
        initial={{ opacity: 0, scale: 0.92, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Emoji */}
        <div className="text-6xl sm:text-8xl mb-5 sm:mb-6 float-animation will-change-transform">
          {content.emoji}
        </div>
        
        {/* Title */}
        <h2 className={cn(
          "font-orbitron text-3xl sm:text-4xl font-black mb-2",
          content.color
        )}>
          {content.title}
        </h2>
        
        {/* Subtitle */}
        <p className="text-muted-foreground text-lg mb-4">
          {content.subtitle}
        </p>

        {/* Coins Won Display for Challenge Mode */}
        {isChallengeMatch && result === 'win' && coinsWon > 0 && (
          <motion.div
            className="flex items-center justify-center gap-2 mb-6 bg-yellow-500/20 rounded-full px-6 py-3 mx-auto w-fit will-change-transform"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.12, duration: 0.2, ease: 'easeOut' }}
          >
            <Coins className="w-6 h-6 text-yellow-400" />
            <span className="font-orbitron text-2xl font-bold text-yellow-400">
              +{coinsWon}
            </span>
          </motion.div>
        )}
        
        {/* Winner Symbol */}
        {winner && (
          <div className="mb-6">
            <span 
              className="text-4xl font-orbitron font-black neon-pulse"
              style={{
                textShadow: '0 0 18px currentColor',
              }}
            >
              {winner} Victory!
            </span>
          </div>
        )}

        {/* Share Victory Card button on wins */}
        {result === 'win' && (
          <button
            type="button"
            onClick={handleShareVictory}
            disabled={sharing}
            className="mb-6 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl glass-card neon-border-pink text-xs font-orbitron text-secondary hover:scale-105 active:scale-95 transition-transform disabled:opacity-60"
          >
            {sharedDone ? <Check className="w-4 h-4 text-green-400" /> : <Share2 className="w-4 h-4" />}
            {sharing ? 'Creating Card...' : sharedDone ? 'Victory Card Ready!' : 'Share Victory Card'}
          </button>
        )}
        
        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
          <NeonButton onClick={onNewGame} variant="primary" size="lg">
            {primaryButtonLabel}
          </NeonButton>
          <NeonButton onClick={onHome} variant="ghost" size="lg">
            Home
          </NeonButton>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ResultPopup;
