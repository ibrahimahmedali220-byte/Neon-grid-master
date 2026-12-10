import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy, Star, Zap, Medal, Crown, Award } from 'lucide-react';
import { soundSystem } from '@/lib/soundSystem';
import { getPuzzleLeaderboard, getOrCreateLeaderboardEntry, type PuzzleLeaderboardEntry } from '@/lib/puzzleStore';
import { supabase } from '@/integrations/supabase/client';

interface PuzzleLeaderboardScreenProps {
  onBack: () => void;
}

const PuzzleLeaderboardScreen: React.FC<PuzzleLeaderboardScreenProps> = ({ onBack }) => {
  const [leaderboard, setLeaderboard] = useState<PuzzleLeaderboardEntry[]>([]);
  const [currentUser, setCurrentUser] = useState<PuzzleLeaderboardEntry | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
        const entry = await getOrCreateLeaderboardEntry();
        setCurrentUser(entry);
      }

      const leaders = await getPuzzleLeaderboard(100);
      setLeaderboard(leaders);
      setLoading(false);
    };
    loadData();
  }, []);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="w-6 h-6 text-yellow-400" />;
      case 2: return <Medal className="w-6 h-6 text-gray-300" />;
      case 3: return <Award className="w-6 h-6 text-amber-600" />;
      default: return null;
    }
  };

  const getRankBg = (rank: number) => {
    switch (rank) {
      case 1: return 'bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border-yellow-500/50';
      case 2: return 'bg-gradient-to-r from-gray-400/20 to-gray-500/20 border-gray-400/50';
      case 3: return 'bg-gradient-to-r from-amber-600/20 to-amber-700/20 border-amber-600/50';
      default: return 'bg-card/30 border-border';
    }
  };

  const getCurrentUserRank = (): number => {
    if (!currentUserId) return 0;
    const index = leaderboard.findIndex(l => l.user_id === currentUserId);
    return index + 1;
  };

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
          <Trophy className="w-6 h-6 text-yellow-400" />
          <span className="font-orbitron text-lg font-bold">LEADERBOARD</span>
        </div>

        <div className="w-9" />
      </div>

      {/* Current User Card */}
      {currentUser && (
        <div className="p-4">
          <motion.div
            className="glass-card p-4 rounded-xl neon-border-cyan"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="font-orbitron text-lg font-bold text-primary">
                  #{getCurrentUserRank() || '?'}
                </span>
              </div>
              <div className="flex-1">
                <p className="font-medium">{currentUser.username}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>Level {currentUser.highest_level}</span>
                  <span className="flex items-center gap-1">
                    <Zap className="w-3 h-3 text-yellow-400" />
                    Best: {currentUser.best_streak}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Total Coins</p>
                <p className="font-orbitron text-lg neon-text-yellow">{currentUser.total_coins_earned}🪙</p>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Leaderboard List */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-12">
            <Trophy className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No players yet. Be the first!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((player, index) => {
              const rank = index + 1;
              const isCurrentUser = player.user_id === currentUserId;

              return (
                <motion.div
                  key={player.id}
                  className={`p-4 rounded-xl border transition-all ${getRankBg(rank)} ${
                    isCurrentUser ? 'ring-2 ring-primary' : ''
                  }`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.02 }}
                >
                  <div className="flex items-center gap-4">
                    {/* Rank */}
                    <div className="w-10 h-10 rounded-full flex items-center justify-center">
                      {getRankIcon(rank) || (
                        <span className="font-orbitron font-bold text-muted-foreground">
                          {rank}
                        </span>
                      )}
                    </div>

                    {/* Avatar & Name */}
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium truncate ${isCurrentUser ? 'text-primary' : ''}`}>
                        {player.username}
                        {isCurrentUser && <span className="text-xs ml-2 text-primary">(You)</span>}
                      </p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{player.total_completed} completed</span>
                        <span className="flex items-center gap-1">
                          <Star className="w-3 h-3 text-yellow-400" />
                          {player.best_streak}
                        </span>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="text-right">
                      <p className="font-orbitron text-lg font-bold neon-text-purple">
                        Lv.{player.highest_level}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {player.total_coins_earned}🪙
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default PuzzleLeaderboardScreen;
