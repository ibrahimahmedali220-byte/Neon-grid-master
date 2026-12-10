import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, TrendingUp, TrendingDown, History } from 'lucide-react';
import { getUserProgress, type UserProgress } from '@/lib/progressStore';
import { cn } from '@/lib/utils';

interface WalletDisplayProps {
  className?: string;
  showHistory?: boolean;
  onCoinsChange?: (newCoins: number) => void;
}

const WalletDisplay: React.FC<WalletDisplayProps> = ({ 
  className, 
  showHistory = false,
  onCoinsChange 
}) => {
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [prevCoins, setPrevCoins] = useState(0);
  const [coinChange, setCoinChange] = useState<number | null>(null);

  useEffect(() => {
    const loadProgress = async () => {
      const data = await getUserProgress();
      if (data) {
        if (prevCoins > 0 && data.coins !== prevCoins) {
          const change = data.coins - prevCoins;
          setCoinChange(change);
          onCoinsChange?.(data.coins);
          setTimeout(() => setCoinChange(null), 2000);
        }
        setPrevCoins(data.coins);
        setProgress(data);
      }
    };

    loadProgress();
    
    // Poll for updates
    const interval = setInterval(loadProgress, 3000);
    return () => clearInterval(interval);
  }, [prevCoins, onCoinsChange]);

  if (!progress) return null;

  return (
    <motion.div
      className={cn(
        "glass-card p-4 rounded-2xl neon-border-cyan relative overflow-hidden",
        className
      )}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      {/* Animated Background */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-yellow-500/5 via-transparent to-yellow-500/5"
        animate={{ x: ['-100%', '100%'] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
      />

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <Wallet className="w-5 h-5 text-yellow-400" />
          <span className="font-orbitron text-sm text-muted-foreground">Wallet</span>
        </div>

        {/* Balance */}
        <div className="flex items-baseline gap-2">
          <motion.span
            className="text-4xl"
            animate={coinChange ? { scale: [1, 1.2, 1] } : {}}
            transition={{ duration: 0.3 }}
          >
            🪙
          </motion.span>
          <motion.span
            key={progress.coins}
            className="font-orbitron text-3xl font-black neon-text-yellow"
            initial={{ scale: 1.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
          >
            {progress.coins.toLocaleString()}
          </motion.span>
        </div>

        {/* Coin Change Animation */}
        <AnimatePresence>
          {coinChange && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              className={cn(
                "absolute top-2 right-2 px-2 py-1 rounded-full font-orbitron font-bold text-sm flex items-center gap-1",
                coinChange > 0 
                  ? "bg-green-500/20 text-green-400" 
                  : "bg-red-500/20 text-red-400"
              )}
            >
              {coinChange > 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              {coinChange > 0 ? '+' : ''}{coinChange}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats */}
        {showHistory && (
          <div className="mt-4 pt-3 border-t border-border/50 grid grid-cols-2 gap-2 text-sm">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-400" />
              <div>
                <p className="text-muted-foreground text-xs">Earned</p>
                <p className="font-orbitron font-bold text-green-400">
                  {progress.total_coins_earned.toLocaleString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-red-400" />
              <div>
                <p className="text-muted-foreground text-xs">Spent</p>
                <p className="font-orbitron font-bold text-red-400">
                  {progress.total_coins_spent.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default WalletDisplay;
