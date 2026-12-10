import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, TrendingUp, Zap } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { isSupabaseConfigured } from '@/integrations/supabase/client';
import { 
  getUserProgress, 
  getXpForLevel, 
  type UserProgress 
} from '@/lib/progressStore';
import { cn } from '@/lib/utils';

interface LevelDisplayProps {
  compact?: boolean;
  className?: string;
  onLevelUp?: (level: number) => void;
}

const LevelDisplay: React.FC<LevelDisplayProps> = ({ 
  compact = false, 
  className,
  onLevelUp 
}) => {
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const prevLevelRef = useRef(0);
  const onLevelUpRef = useRef(onLevelUp);

  useEffect(() => {
    onLevelUpRef.current = onLevelUp;
  }, [onLevelUp]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;
    let levelUpTimer: ReturnType<typeof setTimeout> | null = null;

    const loadProgress = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const data = await getUserProgress();
      if (!active || !data) return;

      if (prevLevelRef.current > 0 && data.current_level > prevLevelRef.current) {
        setShowLevelUp(true);
        onLevelUpRef.current?.(data.current_level);
        if (levelUpTimer) clearTimeout(levelUpTimer);
        levelUpTimer = setTimeout(() => {
          if (active) setShowLevelUp(false);
        }, 3000);
      }
      prevLevelRef.current = data.current_level;
      setProgress(data);
    };

    loadProgress();

    const interval = setInterval(loadProgress, 15000);
    return () => {
      active = false;
      clearInterval(interval);
      if (levelUpTimer) clearTimeout(levelUpTimer);
    };
  }, []);

  if (!progress) return null;

  const xpNeeded = getXpForLevel(progress.current_level);
  const progressPercent = (progress.level_progress / xpNeeded) * 100;

  if (compact) {
    return (
      <motion.div
        className={cn(
          "glass-card px-4 py-2 rounded-full flex items-center gap-2 neon-border-cyan",
          className
        )}
        whileHover={{ scale: 1.05 }}
      >
        <div 
          className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center"
          style={{ boxShadow: '0 0 15px hsl(var(--primary) / 0.5)' }}
        >
          <span className="font-orbitron font-bold text-sm text-primary-foreground">
            {progress.current_level}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground">Level</span>
          <Progress value={progressPercent} className="h-1.5 w-16" />
        </div>
      </motion.div>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "glass-card p-6 rounded-2xl neon-border-cyan",
          className
        )}
      >
        {/* Level Badge */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <motion.div
              className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center relative"
              style={{ boxShadow: '0 0 30px hsl(var(--primary) / 0.5)' }}
              animate={{ 
                boxShadow: [
                  '0 0 30px hsl(var(--primary) / 0.5)',
                  '0 0 50px hsl(var(--primary) / 0.7)',
                  '0 0 30px hsl(var(--primary) / 0.5)',
                ]
              }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <span className="font-orbitron font-black text-2xl text-primary-foreground">
                {progress.current_level}
              </span>
              <Star className="absolute -top-2 -right-2 w-6 h-6 text-yellow-400 fill-yellow-400" />
            </motion.div>
            <div>
              <h3 className="font-orbitron text-xl font-bold neon-text-cyan">
                Level {progress.current_level}
              </h3>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <TrendingUp className="w-4 h-4" />
                {progress.total_xp.toLocaleString()} Total XP
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1 text-yellow-400">
              <Zap className="w-4 h-4 fill-yellow-400" />
              <span className="font-orbitron font-bold">+10</span>
            </div>
            <span className="text-xs text-muted-foreground">per level</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-orbitron text-primary">
              {progress.level_progress} / {xpNeeded} XP
            </span>
          </div>
          <div className="relative">
            <Progress value={progressPercent} className="h-4" />
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              animate={{ x: ['-100%', '100%'] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              style={{ width: '50%' }}
            />
          </div>
          <p className="text-xs text-muted-foreground text-center">
            {xpNeeded - progress.level_progress} XP until Level {progress.current_level + 1}
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="glass-card p-3 rounded-xl text-center">
            <p className="text-2xl font-orbitron font-bold text-primary">
              {progress.games_won}
            </p>
            <p className="text-xs text-muted-foreground">Games Won</p>
          </div>
          <div className="glass-card p-3 rounded-xl text-center">
            <p className="text-2xl font-orbitron font-bold text-secondary">
              {progress.games_played}
            </p>
            <p className="text-xs text-muted-foreground">Games Played</p>
          </div>
        </div>
      </motion.div>

      {/* Level Up Animation */}
      <AnimatePresence>
        {showLevelUp && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
            onClick={() => setShowLevelUp(false)}
          >
            <motion.div
              className="text-center"
              animate={{ 
                y: [0, -20, 0],
                scale: [1, 1.1, 1]
              }}
              transition={{ duration: 0.5, repeat: 3 }}
            >
              <motion.div
                className="w-32 h-32 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center"
                animate={{ 
                  boxShadow: [
                    '0 0 50px hsl(var(--primary))',
                    '0 0 100px hsl(var(--primary))',
                    '0 0 50px hsl(var(--primary))',
                  ]
                }}
                transition={{ duration: 1, repeat: Infinity }}
              >
                <Star className="w-16 h-16 text-yellow-400 fill-yellow-400" />
              </motion.div>
              <h2 className="font-orbitron text-4xl font-black neon-text-cyan mb-2">
                LEVEL UP!
              </h2>
              <p className="font-orbitron text-6xl font-black text-primary mb-4">
                {progress.current_level}
              </p>
              <div className="flex items-center justify-center gap-2 text-yellow-400">
                <span className="text-2xl">🪙</span>
                <span className="font-orbitron text-xl">+10 Coins!</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default LevelDisplay;
