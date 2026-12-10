import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface CoinDisplayProps {
  coins: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const CoinDisplay: React.FC<CoinDisplayProps> = ({ coins, className, size = 'md' }) => {
  const [displayCoins, setDisplayCoins] = useState(coins);
  const [isAnimating, setIsAnimating] = useState(false);
  
  useEffect(() => {
    if (coins !== displayCoins) {
      setIsAnimating(true);
      const timeout = setTimeout(() => {
        setDisplayCoins(coins);
        setIsAnimating(false);
      }, 300);
      return () => clearTimeout(timeout);
    }
  }, [coins, displayCoins]);
  
  const sizes = {
    sm: "text-sm px-3 py-1",
    md: "text-lg px-4 py-2",
    lg: "text-2xl px-6 py-3",
  };
  
  return (
    <div 
      className={cn(
        "glass-card rounded-full flex items-center gap-2 neon-border-cyan",
        sizes[size],
        isAnimating && "coin-spin",
        className
      )}
    >
      <span className="text-2xl">🪙</span>
      <span className="font-orbitron font-bold neon-text-yellow">
        {displayCoins.toLocaleString()}
      </span>
    </div>
  );
};

export default CoinDisplay;
