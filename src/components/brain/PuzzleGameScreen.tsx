import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Clock, Zap, Brain, Home, RotateCcw, ArrowRight, Lightbulb, SkipForward } from 'lucide-react';
import { soundSystem } from '@/lib/soundSystem';
import { getPuzzleByLevel, checkAnswer, revealHint, skipLevel, HINT_COSTS, SKIP_COST, type BrainPuzzle } from '@/lib/puzzleStore';
import NeonButton from '@/components/game/NeonButton';
import { useToast } from '@/hooks/use-toast';
import confetti from 'canvas-confetti';


interface PuzzleGameScreenProps {
  level: number;
  coins: number;
  onBack: () => void;
  onComplete: (coinsEarned: number, leveledUp: boolean) => void;
  onCoinsUpdate: (newCoins: number) => void;
}

const PuzzleGameScreen: React.FC<PuzzleGameScreenProps> = ({
  level,
  coins,
  onBack,
  onComplete,
  onCoinsUpdate,
}) => {
  const [puzzle, setPuzzle] = useState<BrainPuzzle | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [revealedHints, setRevealedHints] = useState<string[]>([]);
  const [usingHint, setUsingHint] = useState(false);

  const [showResult, setShowResult] = useState<'correct' | 'wrong' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [streak, setStreak] = useState(0);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const { toast } = useToast();


  useEffect(() => {
    let active = true;
    const loadPuzzle = async () => {
      setUserAnswer('');
      setShowResult(null);
      setRevealedHints([]);
      setCoinsEarned(0);
      setTimeLeft(null);

      const p = await getPuzzleByLevel(level);
      if (!active) return;
      setPuzzle(p);
      if (p?.timer_seconds) {
        setTimeLeft(p.timer_seconds);
      }
    };
    loadPuzzle();
    return () => { active = false; };
  }, [level]);

  const isTimerActive = timeLeft !== null && timeLeft > 0 && !showResult;

  useEffect(() => {
    if (!isTimerActive) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          soundSystem.playError();
          setShowResult('wrong');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerActive]);

  const handleSubmit = async () => {
    if (!puzzle || !userAnswer.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const result = await checkAnswer(puzzle.id, level, userAnswer);
      if (result.correct) {
        soundSystem.playWin();
        setShowResult('correct');
        setStreak(result.streak);
        setCoinsEarned(result.coinsEarned);
        onCoinsUpdate(coins + result.coinsEarned);
        try {
          confetti({ particleCount: 80, spread: 60, origin: { y: 0.7 }, colors: ['#22d3ee', '#a855f7', '#ec4899', '#facc15'] });
        } catch {
          // Ignore canvas confetti errors on constrained devices
        }
      } else {
        soundSystem.playError();
        setShowResult('wrong');
      }
    } catch {
      toast({ title: "Could not submit answer", description: "Please try again.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    onComplete(coinsEarned, streak > 0 && streak % 5 === 0);
  };

  const handlePlayAgain = () => {
    // Replay the same puzzle
    setShowResult(null);
    setUserAnswer('');
    setCoinsEarned(0);
    if (puzzle?.timer_seconds) {
      setTimeLeft(puzzle.timer_seconds);
    }
  };

  const nextHintNumber = (revealedHints.length + 1) as 1 | 2 | 3;
  const availableHints = puzzle ? [puzzle.hint1, puzzle.hint2, puzzle.hint3].filter(Boolean) : [];
  const hasMoreHints = revealedHints.length < availableHints.length && revealedHints.length < 3;
  const nextHintCost = HINT_COSTS[revealedHints.length] ?? HINT_COSTS[HINT_COSTS.length - 1];

  const handleUseHint = async () => {
    if (!puzzle || !hasMoreHints || usingHint || showResult) return;
    if (coins < nextHintCost) {
      toast({ title: "Not enough coins!", description: `You need ${nextHintCost} coins for Hint ${nextHintNumber}.`, variant: "destructive" });
      return;
    }
    setUsingHint(true);
    try {
      const result = await revealHint(level, nextHintNumber);
      if (result.success && result.hint) {
        soundSystem.playClick();
        setRevealedHints(prev => [...prev, result.hint!]);
        onCoinsUpdate(coins - nextHintCost);
      } else {
        toast({ title: "Hint unavailable", description: "Could not unlock hint.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Hint unavailable", description: "Please try again.", variant: "destructive" });
    } finally {
      setUsingHint(false);
    }
  };

  const handleSkip = async () => {
    if (coins < SKIP_COST) {
      toast({ title: "Not enough coins!", description: `You need ${SKIP_COST} coins to skip.`, variant: "destructive" });
      return;
    }
    try {
      const success = await skipLevel(level);
      if (success) {
        soundSystem.playClick();
        onCoinsUpdate(coins - SKIP_COST);
        toast({ title: "⏭️ Level Skipped", description: `Used ${SKIP_COST} coins to skip level ${level}.` });
        onComplete(0, false);
      }
    } catch {
      toast({ title: "Skip unavailable", description: "Please try again.", variant: "destructive" });
    }
  };

  const handleSelectOption = (option: string) => {
    if (showResult) return;
    setUserAnswer(option);
    soundSystem.playClick();
  };

  if (!puzzle) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Brain className="w-16 h-16 text-purple-400 mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">Loading puzzle...</p>
        </div>
      </div>
    );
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
        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded text-xs font-bold ${
            puzzle.difficulty === 'easy' ? 'bg-green-500/20 text-green-400' :
            puzzle.difficulty === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
            puzzle.difficulty === 'hard' ? 'bg-orange-500/20 text-orange-400' :
            'bg-red-500/20 text-red-400'
          }`}>
            {puzzle.difficulty.toUpperCase()}
          </span>
          <span className="font-orbitron text-lg font-bold">Level {level}</span>
        </div>
        <div className="glass-card px-3 py-1.5 rounded-full flex items-center gap-2 neon-border-cyan">
          <span className="text-lg">🪙</span>
          <span className="font-orbitron text-sm font-bold neon-text-yellow">{coins}</span>
        </div>
      </div>

      {/* Timer */}
      {timeLeft !== null && (
        <div className="flex justify-center py-2">
          <motion.div
            className={`flex items-center gap-2 px-4 py-2 rounded-full ${
              timeLeft <= 10 ? 'bg-red-500/20 border border-red-500/50' : 'bg-card/50 border border-border'
            }`}
            animate={timeLeft <= 10 ? { scale: [1, 1.05, 1] } : {}}
            transition={{ repeat: Infinity, duration: 0.5 }}
          >
            <Clock className={`w-5 h-5 ${timeLeft <= 10 ? 'text-red-400' : 'text-cyan-400'}`} />
            <span className={`font-orbitron font-bold ${timeLeft <= 10 ? 'text-red-400' : 'text-cyan-400'}`}>
              {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </span>
          </motion.div>
        </div>
      )}

      {/* Streak Display */}
      {streak > 0 && !showResult && (
        <div className="flex justify-center py-1">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-500/20 border border-yellow-500/30">
            <Zap className="w-4 h-4 text-yellow-400" />
            <span className="font-rajdhani text-sm text-yellow-400">Streak: {streak}x</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        <div className="mb-4">
          <span className="px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-400 text-sm font-rajdhani">
            {puzzle.category.charAt(0).toUpperCase() + puzzle.category.slice(1)} Puzzle
          </span>
        </div>

        <motion.div
          className="glass-card p-6 rounded-2xl neon-border-purple w-full max-w-lg mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <p className="text-lg md:text-xl font-medium text-center leading-relaxed">
            {puzzle.question}
          </p>
        </motion.div>


        {puzzle.options ? (
          <div className="grid grid-cols-2 gap-3 w-full max-w-lg mb-6">
            {puzzle.options.map((option, index) => (
              <motion.button
                key={index}
                onClick={() => handleSelectOption(option)}
                className={`p-4 rounded-xl text-left transition-all ${
                  userAnswer === option
                    ? 'bg-primary/30 border-2 border-primary neon-text-cyan'
                    : 'glass-card border border-border hover:border-primary/50'
                }`}
                whileTap={{ scale: 0.98 }}
                disabled={showResult !== null}
              >
                <span className="font-medium">{option}</span>
              </motion.button>
            ))}
          </div>
        ) : (
          <div className="w-full max-w-lg mb-6">
            <input
              type="text"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Type your answer..."
              className="w-full p-4 rounded-xl bg-card/50 border border-border focus:border-primary outline-none font-medium text-center text-lg"
              disabled={showResult !== null}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>
        )}

        {revealedHints.length > 0 && (
          <div className="w-full max-w-lg mb-4 space-y-2">
            {revealedHints.map((hint, idx) => (
              <div
                key={idx}
                className="glass-card px-4 py-2.5 rounded-xl border border-yellow-500/30 flex items-start gap-2"
              >
                <Lightbulb className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-yellow-200">
                  <span className="font-bold text-yellow-400">Hint {idx + 1}:</span> {hint}
                </p>
              </div>
            ))}
          </div>
        )}

        <NeonButton
          onClick={handleSubmit}
          variant="primary"
          size="lg"
          className="w-full max-w-lg mb-3"
          disabled={!userAnswer.trim() || isSubmitting || showResult !== null}
        >
          {isSubmitting ? 'Checking...' : 'SUBMIT ANSWER'}
        </NeonButton>

        <div className="grid grid-cols-2 gap-3 w-full max-w-lg mb-4">
          <button
            type="button"
            onClick={handleUseHint}
            disabled={!hasMoreHints || usingHint || showResult !== null}
            className="glass-card px-4 py-2.5 rounded-xl border border-yellow-500/30 hover:border-yellow-400/60 disabled:opacity-40 flex items-center justify-center gap-2 text-sm font-rajdhani font-semibold text-yellow-400 transition-colors"
          >
            <Lightbulb className="w-4 h-4" />
            <span>
              {hasMoreHints ? `Hint ${nextHintNumber} (${nextHintCost}🪙)` : 'All Hints Used'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleSkip}
            disabled={showResult !== null}
            className="glass-card px-4 py-2.5 rounded-xl border border-border hover:border-primary/50 disabled:opacity-40 flex items-center justify-center gap-2 text-sm font-rajdhani font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <SkipForward className="w-4 h-4" />
            <span>Skip ({SKIP_COST}🪙)</span>
          </button>
        </div>

      </div>

      {/* ===== CORRECT ANSWER OVERLAY ===== */}
      <AnimatePresence>
        {showResult === 'correct' && (
          <motion.div
            className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="glass-card rounded-3xl p-8 max-w-sm w-full text-center neon-border-cyan"
              initial={{ scale: 0, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', damping: 15 }}
            >
              <motion.div
                className="text-7xl mb-4"
                animate={{ scale: [1, 1.3, 1], rotate: [0, 10, -10, 0] }}
                transition={{ repeat: 2, duration: 0.5 }}
              >
                🎉
              </motion.div>
              <h2 className="font-orbitron text-3xl font-black text-green-400 mb-2" style={{ textShadow: '0 0 20px rgba(34,197,94,0.6)' }}>
                Congratulations!
              </h2>
              <p className="text-muted-foreground mb-2">Level {level} Complete!</p>

              {coinsEarned > 0 && (
                <motion.div
                  className="flex items-center justify-center gap-2 mb-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <span className="text-2xl">🪙</span>
                  <span className="font-orbitron text-xl font-bold text-yellow-400">+{coinsEarned}</span>
                </motion.div>
              )}

              {streak > 0 && (
                <div className="flex items-center justify-center gap-1 mb-4">
                  <Zap className="w-4 h-4 text-yellow-400" />
                  <span className="text-yellow-400 font-rajdhani text-sm">Streak: {streak}x</span>
                </div>
              )}

              <div className="flex flex-col gap-3 mt-6">
                <NeonButton onClick={handleNext} variant="primary" size="lg" className="w-full">
                  <ArrowRight className="w-5 h-5 mr-2 inline" /> NEXT LEVEL
                </NeonButton>
                <NeonButton onClick={handlePlayAgain} variant="secondary" size="md" className="w-full">
                  <RotateCcw className="w-4 h-4 mr-2 inline" /> Play Again
                </NeonButton>
                <NeonButton onClick={onBack} variant="ghost" size="md" className="w-full">
                  <Home className="w-4 h-4 mr-2 inline" /> Home
                </NeonButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== WRONG ANSWER OVERLAY ===== */}
      <AnimatePresence>
        {showResult === 'wrong' && (
          <motion.div
            className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="glass-card rounded-3xl p-8 max-w-sm w-full text-center"
              style={{ border: '1px solid rgba(239,68,68,0.5)', boxShadow: '0 0 30px rgba(239,68,68,0.3)' }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', damping: 15 }}
            >
              <motion.div
                className="text-7xl mb-4"
                animate={{ x: [0, -10, 10, -10, 10, 0] }}
                transition={{ duration: 0.5 }}
              >
                😢
              </motion.div>
              <h2 className="font-orbitron text-3xl font-black text-red-400 mb-2" style={{ textShadow: '0 0 20px rgba(239,68,68,0.6)' }}>
                Wrong Answer!
              </h2>
              <p className="text-muted-foreground mb-6">Don't give up, try again!</p>

              <div className="flex flex-col gap-3">
                <NeonButton onClick={handlePlayAgain} variant="secondary" size="md" className="w-full">
                  <RotateCcw className="w-4 h-4 mr-2 inline" /> Try Again
                </NeonButton>

                <NeonButton onClick={onBack} variant="ghost" size="md" className="w-full">
                  <Home className="w-4 h-4 mr-2 inline" /> Home
                </NeonButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PuzzleGameScreen;
