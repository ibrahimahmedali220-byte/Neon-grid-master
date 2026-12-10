import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Brain, Trophy, Calendar, Layers, Settings, Play, Coins, Star, Zap } from 'lucide-react';
import { soundSystem } from '@/lib/soundSystem';
import { getCurrentPuzzleLevel, getPuzzleLeaderboard, getDailyChallenge, getOrCreateLeaderboardEntry, type PuzzleLeaderboardEntry } from '@/lib/puzzleStore';
import NeonButton from '@/components/game/NeonButton';

interface BrainMasterHomeProps {
  coins: number;
  onBack: () => void;
  onStartGame: () => void;
  onLevels: () => void;
  onDailyChallenge: () => void;
  onLeaderboard: () => void;
  onSettings: () => void;
  onAdmin?: () => void;
}

const BrainMasterHome: React.FC<BrainMasterHomeProps> = ({
  coins,
  onBack,
  onStartGame,
  onLevels,
  onDailyChallenge,
  onLeaderboard,
  onSettings,
  onAdmin,
}) => {
  const [currentLevel, setCurrentLevel] = useState(1);
  const [streak, setStreak] = useState(0);
  const [topPlayers, setTopPlayers] = useState<PuzzleLeaderboardEntry[]>([]);

  useEffect(() => {
    const loadData = async () => {
      const level = await getCurrentPuzzleLevel();
      setCurrentLevel(level);

      const entry = await getOrCreateLeaderboardEntry();
      if (entry) setStreak(entry.current_streak);

      const leaderboard = await getPuzzleLeaderboard(3);
      setTopPlayers(leaderboard);
    };
    loadData();
  }, []);

  const handleClick = (callback: () => void) => {
    soundSystem.playClick();
    callback();
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-purple-900/20 grid-lines">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <motion.button
          onClick={() => handleClick(onBack)}
          className="p-2 rounded-full bg-card/80 border border-border hover:bg-card transition-colors"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <ArrowLeft className="w-5 h-5 text-primary" />
        </motion.button>

        <div className="flex items-center gap-2">
          <Brain className="w-6 h-6 text-purple-400" />
          <span className="font-orbitron text-lg font-bold neon-text-purple">Brain Master</span>
        </div>

        <div className="glass-card px-3 py-1.5 rounded-full flex items-center gap-2 neon-border-cyan">
          <span className="text-lg">🪙</span>
          <span className="font-orbitron text-sm font-bold neon-text-yellow">{coins}</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 gap-6">
        {/* Level Progress Card */}
        <motion.div
          className="glass-card p-6 rounded-2xl neon-border-purple w-full max-w-md"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                <Layers className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <p className="text-muted-foreground text-sm">Current Level</p>
                <p className="font-orbitron text-2xl font-bold neon-text-purple">{currentLevel}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1">
                <Zap className="w-4 h-4 text-yellow-400" />
                <span className="font-rajdhani text-sm text-yellow-400">Streak: {streak}</span>
              </div>
              <p className="text-muted-foreground text-xs">{500 - currentLevel + 1} levels to go</p>
            </div>
          </div>
          
          <div className="w-full bg-card/50 rounded-full h-3 overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
              initial={{ width: 0 }}
              animate={{ width: `${(currentLevel / 500) * 100}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </div>
        </motion.div>

        {/* Start Game Button */}
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <NeonButton
            onClick={() => handleClick(onStartGame)}
            variant="primary"
            size="lg"
            className="w-full text-xl py-6"
          >
            <div className="flex items-center justify-center gap-3">
              <Play className="w-6 h-6" />
              <span>START PUZZLE</span>
            </div>
          </NeonButton>
        </motion.div>

        {/* Action Buttons Grid */}
        <div className="grid grid-cols-2 gap-4 w-full max-w-md">
          <motion.button
            onClick={() => handleClick(onLevels)}
            className="glass-card p-4 rounded-xl neon-border-cyan hover:scale-105 transition-transform"
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Layers className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
            <p className="font-orbitron text-sm neon-text-cyan">LEVELS</p>
            <p className="text-muted-foreground text-xs mt-1">500 Puzzles</p>
          </motion.button>

          <motion.button
            onClick={() => handleClick(onDailyChallenge)}
            className="glass-card p-4 rounded-xl neon-border-pink hover:scale-105 transition-transform"
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Calendar className="w-8 h-8 text-pink-400 mx-auto mb-2" />
            <p className="font-orbitron text-sm neon-text-pink">DAILY</p>
            <p className="text-muted-foreground text-xs mt-1">+50 Bonus</p>
          </motion.button>

          <motion.button
            onClick={() => handleClick(onLeaderboard)}
            className="glass-card p-4 rounded-xl neon-border-yellow hover:scale-105 transition-transform"
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Trophy className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
            <p className="font-orbitron text-sm neon-text-yellow">RANKS</p>
            <p className="text-muted-foreground text-xs mt-1">Top Players</p>
          </motion.button>

          <motion.button
            onClick={() => handleClick(onSettings)}
            className="glass-card p-4 rounded-xl neon-border-cyan hover:scale-105 transition-transform"
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Settings className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
            <p className="font-orbitron text-sm neon-text-cyan">SETTINGS</p>
            <p className="text-muted-foreground text-xs mt-1">Options</p>
          </motion.button>

        </div>

        {/* Mini Leaderboard */}
        {topPlayers.length > 0 && (
          <motion.div
            className="glass-card p-4 rounded-xl w-full max-w-md"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <div className="flex items-center justify-between mb-3">
              <p className="font-orbitron text-sm text-muted-foreground">Top Players</p>
              <button onClick={() => handleClick(onLeaderboard)} className="text-primary text-xs hover:underline">
                View All →
              </button>
            </div>
            <div className="space-y-2">
              {topPlayers.map((player, index) => (
                <div key={player.id} className="flex items-center gap-3 p-2 rounded-lg bg-card/30">
                  <span className="w-6 h-6 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-xs font-bold text-black">
                    {index + 1}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{player.username}</p>
                    <p className="text-xs text-muted-foreground">Level {player.highest_level}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-yellow-400" />
                    <span className="text-xs text-yellow-400">{player.best_streak}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default BrainMasterHome;
