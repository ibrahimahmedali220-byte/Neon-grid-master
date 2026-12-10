import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, Gift, CheckCircle, Clock, Coins, Sparkles } from 'lucide-react';
import { soundSystem } from '@/lib/soundSystem';
import { getDailyChallenge, isDailyChallengeCompleted, completeDailyChallenge, checkAnswer, type DailyChallenge } from '@/lib/puzzleStore';
import NeonButton from '@/components/game/NeonButton';
import { useToast } from '@/hooks/use-toast';

interface DailyChallengeScreenProps {
  coins: number;
  onBack: () => void;
  onCoinsUpdate: (newCoins: number) => void;
}

const DailyChallengeScreen: React.FC<DailyChallengeScreenProps> = ({
  coins,
  onBack,
  onCoinsUpdate,
}) => {
  const [challenge, setChallenge] = useState<DailyChallenge | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [userAnswer, setUserAnswer] = useState('');
  const [showResult, setShowResult] = useState<'correct' | 'wrong' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const loadChallenge = async () => {
      setLoading(true);
      const dailyChallenge = await getDailyChallenge();
      setChallenge(dailyChallenge);
      
      const completed = await isDailyChallengeCompleted();
      setIsCompleted(completed);
      setLoading(false);
    };
    loadChallenge();
  }, []);

  const handleSubmit = async () => {
    if (!challenge || !challenge.puzzle || !userAnswer.trim() || isSubmitting) return;

    setIsSubmitting(true);
    
    const result = await checkAnswer(
      challenge.puzzle.id,
      challenge.puzzle.level,
      userAnswer
    );

    if (result.correct) {
      soundSystem.playWin();
      setShowResult('correct');

      // Complete daily challenge for bonus
      const success = await completeDailyChallenge(challenge.id, challenge.bonus_coins);
      if (success) {
        onCoinsUpdate(coins + result.coinsEarned + challenge.bonus_coins);
        toast({
          title: "🎉 Daily Challenge Complete!",
          description: `You earned ${result.coinsEarned + challenge.bonus_coins} coins!`,
        });
      }
      
      setIsCompleted(true);
    } else {
      soundSystem.playError();
      setShowResult('wrong');
      setTimeout(() => {
        setShowResult(null);
        setUserAnswer('');
      }, 1500);
    }

    setIsSubmitting(false);
  };

  const handleSelectOption = (option: string) => {
    if (showResult || isCompleted) return;
    setUserAnswer(option);
    soundSystem.playClick();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-pink-900/20">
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
          <Calendar className="w-6 h-6 text-pink-400" />
          <span className="font-orbitron text-lg font-bold">DAILY CHALLENGE</span>
        </div>

        <div className="glass-card px-3 py-1.5 rounded-full flex items-center gap-2 neon-border-cyan">
          <span className="text-lg">🪙</span>
          <span className="font-orbitron text-sm font-bold neon-text-yellow">{coins}</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        {!challenge ? (
          <div className="text-center">
            <Calendar className="w-20 h-20 text-muted-foreground mx-auto mb-4" />
            <h2 className="font-orbitron text-xl mb-2">No Challenge Today</h2>
            <p className="text-muted-foreground">Check back tomorrow for a new challenge!</p>
          </div>
        ) : isCompleted ? (
          <motion.div
            className="text-center"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
          >
            <div className="relative">
              <CheckCircle className="w-24 h-24 text-green-400 mx-auto mb-4" />
              <motion.div
                className="absolute inset-0 flex items-center justify-center"
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <Sparkles className="w-32 h-32 text-yellow-400/30" />
              </motion.div>
            </div>
            <h2 className="font-orbitron text-2xl font-bold text-green-400 mb-2">
              CHALLENGE COMPLETED!
            </h2>
            <p className="text-muted-foreground mb-6">
              Come back tomorrow for another challenge!
            </p>
            <div className="glass-card p-4 rounded-xl inline-block">
              <div className="flex items-center gap-2">
                <Gift className="w-6 h-6 text-pink-400" />
                <span className="text-lg">Bonus Earned: </span>
                <span className="font-orbitron text-xl font-bold neon-text-yellow">
                  +{challenge.bonus_coins}🪙
                </span>
              </div>
            </div>
          </motion.div>
        ) : (
          <>
            {/* Bonus Banner */}
            <motion.div
              className="glass-card p-4 rounded-xl neon-border-pink mb-6 w-full max-w-lg"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Gift className="w-8 h-8 text-pink-400" />
                  <div>
                    <p className="font-medium">Daily Bonus</p>
                    <p className="text-sm text-muted-foreground">
                      Complete for extra coins!
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-orbitron text-2xl font-bold neon-text-pink">
                    +{challenge.bonus_coins}
                  </p>
                  <p className="text-xs text-muted-foreground">coins</p>
                </div>
              </div>
            </motion.div>

            {/* Puzzle */}
            {challenge.puzzle && (
              <>
                {/* Category Badge */}
                <div className="mb-4">
                  <span className="px-3 py-1 rounded-full bg-pink-500/20 border border-pink-500/30 text-pink-400 text-sm font-rajdhani">
                    {challenge.puzzle.category.charAt(0).toUpperCase() + challenge.puzzle.category.slice(1)} Puzzle
                  </span>
                </div>

                {/* Question Card */}
                <motion.div
                  className="glass-card p-6 rounded-2xl neon-border-pink w-full max-w-lg mb-6"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <p className="text-lg md:text-xl font-medium text-center leading-relaxed">
                    {challenge.puzzle.question}
                  </p>
                </motion.div>

                {/* Options or Input */}
                {challenge.puzzle.options ? (
                  <div className="grid grid-cols-2 gap-3 w-full max-w-lg mb-6">
                    {challenge.puzzle.options.map((option, index) => (
                      <motion.button
                        key={index}
                        onClick={() => handleSelectOption(option)}
                        className={`p-4 rounded-xl text-left transition-all ${
                          userAnswer === option
                            ? 'bg-pink-500/30 border-2 border-pink-500 neon-text-pink'
                            : 'glass-card border border-border hover:border-pink-500/50'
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
                      className="w-full p-4 rounded-xl bg-card/50 border border-border focus:border-pink-500 outline-none font-medium text-center text-lg"
                      disabled={showResult !== null}
                      onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                    />
                  </div>
                )}

                {/* Submit Button */}
                <NeonButton
                  onClick={handleSubmit}
                  variant="secondary"
                  size="lg"
                  className="w-full max-w-lg"
                  disabled={!userAnswer.trim() || isSubmitting || showResult !== null}
                >
                  {isSubmitting ? 'Checking...' : 'SUBMIT ANSWER'}
                </NeonButton>
              </>
            )}
          </>
        )}
      </div>

      {/* Result Overlay */}
      {showResult === 'wrong' && (
        <motion.div
          className="fixed inset-0 bg-red-500/10 pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        />
      )}
    </div>
  );
};

export default DailyChallengeScreen;
