import React, { useState } from 'react';
import { ArrowLeft, Trophy, Medal, Crown, Flame, Clock } from 'lucide-react';
import CoinDisplay from '../game/CoinDisplay';
import { motion } from 'framer-motion';
import { getGameState, type LeaderboardEntry } from '@/lib/gameStore';
import {
  getCurrentSeasonInfo,
  getRankTier,
  getRankProgressPercent,
  estimateRpFromWins,
} from '@/lib/rankSystem';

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
  const [boardView, setBoardView] = useState<'season' | 'all-time'>('season');
  const gameState = getGameState();
  const season = getCurrentSeasonInfo();
  const myTier = getRankTier(gameState.rankPoints);
  const myProgress = getRankProgressPercent(gameState.rankPoints);

  const enrichedLeaderboard = leaderboard
    .map((entry) => {
      const rp = entry.isCurrentUser
        ? gameState.rankPoints
        : entry.rankPoints ?? estimateRpFromWins(entry.totalWins, entry.winStreak);
      return {
        ...entry,
        rankPoints: rp,
        tier: getRankTier(rp),
      };
    })
    .sort((a, b) =>
      boardView === 'season'
        ? (b.rankPoints ?? 0) - (a.rankPoints ?? 0)
        : b.winStreak - a.winStreak || b.totalWins - a.totalWins
    );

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
      <div className="flex-1 overflow-auto px-4 py-6 space-y-6">
        {/* Weekly Season & Player Rank Card */}
        <div className="glass-card p-4 rounded-2xl neon-border-pink space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{myTier.icon}</span>
              <div>
                <p className="font-orbitron text-sm font-bold text-foreground">
                  Season {season.seasonNumber} • <span className={myTier.textClass}>{myTier.name}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {gameState.rankPoints} RP • {gameState.seasonWins} season wins
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-xs font-orbitron text-primary bg-primary/10 px-2.5 py-1 rounded-lg">
              <Clock className="w-3.5 h-3.5" />
              <span>{season.timeRemainingLabel}</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-muted-foreground mb-1">
              <span>{myTier.name}</span>
              <span>
                {myTier.nextMinRp ? `${myTier.nextMinRp - gameState.rankPoints} RP to next tier` : 'Top Tier Reached!'}
              </span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-500"
                style={{ width: `${myProgress}%` }}
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setBoardView('season')}
              className={`flex-1 py-1.5 rounded-xl text-xs font-orbitron transition-colors ${
                boardView === 'season'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted/40 text-muted-foreground hover:text-foreground'
              }`}
            >
              Season Ranks
            </button>
            <button
              type="button"
              onClick={() => setBoardView('all-time')}
              className={`flex-1 py-1.5 rounded-xl text-xs font-orbitron transition-colors ${
                boardView === 'all-time'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted/40 text-muted-foreground hover:text-foreground'
              }`}
            >
              Best Streaks
            </button>
          </div>
        </div>

        {/* Top 3 Podium */}
        <div className="glass-card p-6 rounded-2xl neon-border-cyan">
          <div className="flex items-end justify-center gap-4 h-48">
            {/* 2nd Place */}
            {enrichedLeaderboard[1] && (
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
                  {enrichedLeaderboard[1].name}
                </p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  {boardView === 'season' ? (
                    <span>{enrichedLeaderboard[1].rankPoints} RP</span>
                  ) : (
                    <>
                      <Flame className="w-3 h-3 text-orange-400" />
                      {enrichedLeaderboard[1].winStreak}
                    </>
                  )}
                </div>
                <div className="w-20 h-24 bg-gray-400/30 rounded-t-lg mt-2 flex items-center justify-center">
                  <span className="font-orbitron text-2xl font-bold text-gray-300">2</span>
                </div>
              </motion.div>
            )}
            
            {/* 1st Place */}
            {enrichedLeaderboard[0] && (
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
                  {enrichedLeaderboard[0].name}
                </p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  {boardView === 'season' ? (
                    <span>{enrichedLeaderboard[0].rankPoints} RP</span>
                  ) : (
                    <>
                      <Flame className="w-3 h-3 text-orange-400" />
                      {enrichedLeaderboard[0].winStreak}
                    </>
                  )}
                </div>
                <div className="w-24 h-32 bg-yellow-500/30 rounded-t-lg mt-2 flex items-center justify-center">
                  <span className="font-orbitron text-3xl font-bold text-yellow-400">1</span>
                </div>
              </motion.div>
            )}
            
            {/* 3rd Place */}
            {enrichedLeaderboard[2] && (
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
                  {enrichedLeaderboard[2].name}
                </p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  {boardView === 'season' ? (
                    <span>{enrichedLeaderboard[2].rankPoints} RP</span>
                  ) : (
                    <>
                      <Flame className="w-3 h-3 text-orange-400" />
                      {enrichedLeaderboard[2].winStreak}
                    </>
                  )}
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
            {boardView === 'season' ? `Season ${season.seasonNumber} Standings` : 'Top Players'}
          </h3>
          
          <div className="space-y-2">
            {enrichedLeaderboard.map((entry, index) => (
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
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`font-semibold ${entry.isCurrentUser ? 'neon-text-cyan' : ''}`}>
                        {entry.name} {entry.isCurrentUser && '(You)'}
                      </p>
                      <span className={`text-[10px] font-orbitron px-2 py-0.5 rounded-full border ${entry.tier.badgeClass}`}>
                        {entry.tier.icon} {entry.tier.name}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {entry.totalWins} total wins
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  {boardView === 'season' ? (
                    <>
                      <div className="text-base font-orbitron font-bold neon-text-cyan">
                        {entry.rankPoints} RP
                      </div>
                      <p className="text-xs text-muted-foreground">Streak: {entry.winStreak}</p>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-1 justify-end text-lg font-orbitron font-bold">
                        <Flame className="w-5 h-5 text-orange-400" />
                        <span className="neon-text-pink">{entry.winStreak}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">Win Streak</p>
                    </>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
          
          {enrichedLeaderboard.length === 0 && (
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