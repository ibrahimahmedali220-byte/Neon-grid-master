import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Lock, CheckCircle, Star, Zap } from 'lucide-react';
import { soundSystem } from '@/lib/soundSystem';
import { getUserPuzzleProgress, type UserPuzzleProgress } from '@/lib/puzzleStore';

interface PuzzleLevelsScreenProps {
  onBack: () => void;
  onSelectLevel: (level: number) => void;
}

const PuzzleLevelsScreen: React.FC<PuzzleLevelsScreenProps> = ({ onBack, onSelectLevel }) => {
  const [progress, setProgress] = useState<UserPuzzleProgress[]>([]);
  const [currentUnlocked, setCurrentUnlocked] = useState(1);

  useEffect(() => {
    const loadProgress = async () => {
      const p = await getUserPuzzleProgress();
      setProgress(p);
      
      if (p.length > 0) {
        const completed = p.filter(pp => pp.completed || pp.skipped);
        if (completed.length > 0) {
          const highest = Math.max(...completed.map(pp => pp.level));
          setCurrentUnlocked(highest + 1);
        }
      }
    };
    loadProgress();
  }, []);

  const getProgressForLevel = (level: number): UserPuzzleProgress | undefined => {
    return progress.find(p => p.level === level);
  };

  const handleSelectLevel = (level: number) => {
    if (level <= currentUnlocked) {
      soundSystem.playClick();
      onSelectLevel(level);
    }
  };

  const getDifficulty = (level: number): string => {
    if (level <= 50) return 'easy';
    if (level <= 150) return 'medium';
    if (level <= 300) return 'hard';
    return 'expert';
  };

  const getDifficultyColor = (difficulty: string): string => {
    switch (difficulty) {
      case 'easy': return 'from-green-500 to-emerald-600';
      case 'medium': return 'from-yellow-500 to-orange-500';
      case 'hard': return 'from-orange-500 to-red-500';
      case 'expert': return 'from-red-500 to-purple-600';
      default: return 'from-cyan-500 to-blue-500';
    }
  };

  // Group levels into sets of 25
  const levelGroups: number[][] = [];
  for (let i = 1; i <= 500; i += 25) {
    levelGroups.push(Array.from({ length: 25 }, (_, idx) => i + idx));
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-purple-900/20">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <motion.button
          onClick={() => { soundSystem.playClick(); onBack(); }}
          className="p-2 rounded-full bg-card/80 border border-border hover:bg-card transition-colors"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <ArrowLeft className="w-5 h-5 text-primary" />
        </motion.button>

        <span className="font-orbitron text-lg font-bold">ALL LEVELS</span>

        <div className="flex items-center gap-2 text-muted-foreground text-sm">
          <CheckCircle className="w-4 h-4 text-green-400" />
          <span>{progress.filter(p => p.completed).length}/500</span>
        </div>
      </div>

      {/* Level Grid */}
      <div className="flex-1 overflow-y-auto p-4 pb-20">
        <div className="space-y-8">
          {levelGroups.map((group, groupIndex) => {
            const startLevel = group[0];
            const endLevel = group[group.length - 1];
            const difficulty = getDifficulty(startLevel);
            
            return (
              <div key={groupIndex}>
                {/* Section Header */}
                <div className="flex items-center gap-3 mb-4">
                  <div className={`px-3 py-1 rounded-full bg-gradient-to-r ${getDifficultyColor(difficulty)} text-white text-sm font-bold`}>
                    Levels {startLevel}-{endLevel}
                  </div>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted-foreground uppercase">{difficulty}</span>
                </div>

                {/* Level Grid */}
                <div className="grid grid-cols-5 gap-2">
                  {group.map((level) => {
                    const levelProgress = getProgressForLevel(level);
                    const isCompleted = levelProgress?.completed;
                    const isSkipped = levelProgress?.skipped;
                    const isUnlocked = level <= currentUnlocked;
                    const isCurrent = level === currentUnlocked;

                    return (
                      <motion.button
                        key={level}
                        onClick={() => handleSelectLevel(level)}
                        className={`
                          aspect-square rounded-xl flex flex-col items-center justify-center relative overflow-hidden
                          ${isCompleted ? 'bg-green-500/20 border border-green-500/50' :
                            isSkipped ? 'bg-yellow-500/20 border border-yellow-500/50' :
                            isCurrent ? 'bg-primary/20 border-2 border-primary animate-pulse' :
                            isUnlocked ? 'bg-card/50 border border-border hover:border-primary/50' :
                            'bg-card/20 border border-border/50 opacity-50 cursor-not-allowed'}
                        `}
                        whileHover={isUnlocked ? { scale: 1.05 } : {}}
                        whileTap={isUnlocked ? { scale: 0.95 } : {}}
                        disabled={!isUnlocked}
                      >
                        {isCompleted ? (
                          <CheckCircle className="w-5 h-5 text-green-400 mb-1" />
                        ) : isSkipped ? (
                          <Zap className="w-5 h-5 text-yellow-400 mb-1" />
                        ) : !isUnlocked ? (
                          <Lock className="w-4 h-4 text-muted-foreground mb-1" />
                        ) : null}
                        
                        <span className={`font-orbitron text-sm font-bold ${
                          isCompleted ? 'text-green-400' :
                          isSkipped ? 'text-yellow-400' :
                          isCurrent ? 'text-primary' :
                          isUnlocked ? 'text-foreground' : 'text-muted-foreground'
                        }`}>
                          {level}
                        </span>

                        {/* Stars for completed with no hints */}
                        {isCompleted && levelProgress && levelProgress.hints_used === 0 && (
                          <Star className="w-3 h-3 text-yellow-400 absolute top-1 right-1" />
                        )}

                        {/* Current level indicator */}
                        {isCurrent && (
                          <div className="absolute inset-0 bg-primary/10 animate-pulse" />
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PuzzleLevelsScreen;
