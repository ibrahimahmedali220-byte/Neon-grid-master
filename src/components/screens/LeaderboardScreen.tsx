import React from 'react';
import { ArrowLeft, Trophy, Medal, Crown, Flame } from 'lucide-react';
import CoinDisplay from '../game/CoinDisplay';
import { motion } from 'framer-motion';
import type { LeaderboardEntry } from '@/lib/gameStore';

interface LeaderboardScreenProps {
  leaderboard: LeaderboardEntry[];
  coins: number;
  onBack: () => void;
}

const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  leaderboard,
  coins,
  onBack,
}) => {
  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-6 h-6 text-yellow-400" />;
      case 2:
        return <Medal className="w-6 h-6 text-gray-300" />;
      case 3:
        return <Medal className="w-6 h-6 text-amber-600" />;
      default:
        return <span className="w-6 h-6 flex items-center justify-center text-muted-foreground font-bold">#{rank}</span>;
    }
  };

  const getRankStyle = (rank: number) => {
    switch (rank) {
      case 1:
        return 'neon-border-cyan bg-gradient-to-r from-yellow-500/20 to-transparent';
      case 2:
        return 'border-gray-400/50 bg-gradient-to-r from-gray-400/20 to-transparent';
      case 3:
        return 'border-amber-600/50 bg-gradient-to-r from-amber-600/20 to-transparent';
      default:
        return 'border-muted/30';
    }
  };

  return (
    <div className="min-h-screen flex flex-col grid-lines">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <button
          onClick={onBack}
          className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 neon-border-cyan"
        >
          <ArrowLeft className="w-6 h-6 text-primary" />
        </button>
        
        <h1 className="font-orbitron text-xl font-bold neon-text-cyan flex items-center gap-2">
          <Trophy className="w-6 h-6" />
          Leaderboard
        </h1>
        
        <CoinDisplay coins={coins} size="sm" />
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-auto px-4 py-6">
        {/* Top 3 Podium */}
        <div className="glass-card p-6 rounded-2xl neon-border-cyan mb-6">
          <div className="flex items-end justify-center gap-4 h-48">
            {/* 2nd Place */}
            {leaderboard[1] && (
              <motion.div 
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="flex flex-col items-center"
              >
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-gray-300 to-gray-500 flex items-center justify-center text-2xl mb-2">
                  🥈
                </div>
                <p className="font-orbitron text-sm font-bold text-center truncate max-w-[80px]">
                  {leaderboard[1].name}
                </p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Flame className="w-3 h-3 text-orange-400" />
                  {leaderboard[1].winStreak}
                </div>
                <div className="w-20 h-24 bg-gray-400/30 rounded-t-lg mt-2 flex items-center justify-center">
                  <span className="font-orbitron text-2xl font-bold text-gray-300">2</span>
                </div>
              </motion.div>
            )}
            
            {/* 1st Place */}
            {leaderboard[0] && (
              <motion.div 
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="flex flex-col items-center"
              >
                <Crown className="w-8 h-8 text-yellow-400 mb-1 animate-bounce" />
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-yellow-300 to-yellow-600 flex items-center justify-center text-3xl mb-2 ring-4 ring-yellow-400/50">
                  🏆
                </div>
                <p className="font-orbitron text-sm font-bold text-center truncate max-w-[100px] neon-text-cyan">
                  {leaderboard[0].name}
                </p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Flame className="w-3 h-3 text-orange-400" />
                  {leaderboard[0].winStreak}
                </div>
                <div className="w-24 h-32 bg-yellow-500/30 rounded-t-lg mt-2 flex items-center justify-center">
                  <span className="font-orbitron text-3xl font-bold text-yellow-400">1</span>
                </div>
              </motion.div>
            )}
            
            {/* 3rd Place */}
            {leaderboard[2] && (
              <motion.div 
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="flex flex-col items-center"
              >
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-xl mb-2">
                  🥉
                </div>
                <p className="font-orbitron text-sm font-bold text-center truncate max-w-[70px]">
                  {leaderboard[2].name}
                </p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Flame className="w-3 h-3 text-orange-400" />
                  {leaderboard[2].winStreak}
                </div>
                <div className="w-16 h-16 bg-amber-600/30 rounded-t-lg mt-2 flex items-center justify-center">
                  <span className="font-orbitron text-xl font-bold text-amber-500">3</span>
                </div>
              </motion.div>
            )}
          </div>
        </div>
        
        {/* Full Leaderboard List */}
        <div className="glass-card p-4 rounded-2xl">
          <h3 className="font-orbitron text-lg font-bold mb-4 neon-text-pink flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-400" />
            Top Players
          </h3>
          
          <div className="space-y-2">
            {leaderboard.map((entry, index) => (
              <motion.div 
                key={entry.id}
                initial={{ x: -50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: index * 0.05 }}
                className={`rounded-xl p-4 flex items-center justify-between border ${getRankStyle(index + 1)} ${entry.isCurrentUser ? 'ring-2 ring-primary' : ''}`}
              >
                <div className="flex items-center gap-3">
                  {getRankIcon(index + 1)}
                  <div>
                    <p className={`font-semibold ${entry.isCurrentUser ? 'neon-text-cyan' : ''}`}>
                      {entry.name} {entry.isCurrentUser && '(You)'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {entry.totalWins} total wins
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-lg font-orbitron font-bold">
                    <Flame className="w-5 h-5 text-orange-400" />
                    <span className="neon-text-pink">{entry.winStreak}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Win Streak</p>
                </div>
              </motion.div>
            ))}
          </div>
          
          {leaderboard.length === 0 && (
            <p className="text-center text-muted-foreground py-8">
              No players yet. Start playing to get on the leaderboard!
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeaderboardScreen;