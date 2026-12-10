import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import NeonButton from './NeonButton';
import { Coins } from 'lucide-react';

interface ResultPopupProps {
  result: 'win' | 'loss' | 'draw';
  opponent?: 'computer' | 'friend' | 'online';
  winner?: 'X' | 'O';
  onNewGame: () => void;
  onHome: () => void;
  coinsWon?: number;
  isChallengeMatch?: boolean;
}

const ResultPopup: React.FC<ResultPopupProps> = ({
  result,
  opponent = 'computer',
  winner,
  onNewGame,
  onHome,
  coinsWon = 0,
  isChallengeMatch = false,
}) => {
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
      subtitle: isChallengeMatch ? 'Better luck next time!' : 'Better luck next time!',
      color: 'neon-text-pink',
    };
  };
  
  const content = getResultContent();
  
  return (
    <motion.div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div 
        className="glass-card rounded-3xl p-8 sm:p-12 text-center max-w-md w-full neon-border-cyan"
        initial={{ scale: 0.8, y: 50 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 15 }}
      >
        {/* Emoji */}
        <motion.div 
          className="text-6xl sm:text-8xl mb-6"
          animate={{ 
            y: [0, -10, 0],
            scale: [1, 1.1, 1]
          }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          {content.emoji}
        </motion.div>
        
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
            className="flex items-center justify-center gap-2 mb-6 bg-yellow-500/20 rounded-full px-6 py-3 mx-auto w-fit"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring' }}
          >
            <Coins className="w-6 h-6 text-yellow-400" />
            <span className="font-orbitron text-2xl font-bold text-yellow-400">
              +{coinsWon}
            </span>
          </motion.div>
        )}
        
        {/* Winner Symbol */}
        {winner && (
          <div className="mb-8">
            <span 
              className="text-4xl font-orbitron font-black neon-pulse"
              style={{
                textShadow: '0 0 20px currentColor, 0 0 40px currentColor',
              }}
            >
              {winner} Victory!
            </span>
          </div>
        )}
        
        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <NeonButton onClick={onNewGame} variant="primary" size="lg">
            {isChallengeMatch ? 'Back to Lobby' : 'Play Again'}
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
