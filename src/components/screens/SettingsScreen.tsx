import React from 'react';
import { ArrowLeft } from 'lucide-react';
import NeonButton from '../game/NeonButton';
import CoinDisplay from '../game/CoinDisplay';
import type { GameState } from '@/lib/gameStore';

interface SettingsScreenProps {
  gameState: GameState;
  onBack: () => void;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({
  gameState,
  onBack,
}) => {
  return (
    <div className="min-h-screen flex flex-col grid-lines">
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <button onClick={onBack}
          className="glass-card p-3 rounded-xl hover:scale-110 transition-transform duration-200 neon-border-cyan">
          <ArrowLeft className="w-6 h-6 text-primary" />
        </button>
        <h1 className="font-orbitron text-xl font-bold neon-text-cyan">Settings</h1>
        <CoinDisplay coins={gameState.coins} size="sm" />
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-4 py-6 space-y-6">
        {/* Account Status */}
        <div className="glass-card p-6 rounded-2xl neon-border-cyan scale-in">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-2xl">
              {gameState.selectedAvatar || '👤'}
            </div>
            <div className="flex-1">
              <h2 className="font-orbitron text-xl font-bold text-foreground">{gameState.userName}</h2>
              <p className="text-sm text-muted-foreground">
                <span className="text-green-400">● Player Ready</span>
              </p>
            </div>
          </div>
        </div>

        {/* Game Stats */}
        <div className="glass-card p-6 rounded-2xl scale-in">
          <h3 className="font-orbitron text-lg font-bold mb-4 neon-text-cyan">Game Statistics</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-muted/30 rounded-xl p-4 text-center">
              <p className="text-2xl font-orbitron font-bold text-primary">{gameState.totalGames}</p>
              <p className="text-sm text-muted-foreground">Games Played</p>
            </div>
            <div className="bg-muted/30 rounded-xl p-4 text-center">
              <p className="text-2xl font-orbitron font-bold text-secondary">{gameState.totalWins}</p>
              <p className="text-sm text-muted-foreground">Total Wins</p>
            </div>
            <div className="bg-muted/30 rounded-xl p-4 text-center">
              <p className="text-2xl font-orbitron font-bold text-orange-400">{gameState.currentWinStreak}</p>
              <p className="text-sm text-muted-foreground">Current Streak</p>
            </div>
            <div className="bg-muted/30 rounded-xl p-4 text-center">
              <p className="text-2xl font-orbitron font-bold text-yellow-400">{gameState.bestWinStreak}</p>
              <p className="text-sm text-muted-foreground">Best Streak</p>
            </div>
          </div>
        </div>

        {/* App Info */}
        <div className="text-center py-4">
          <p className="text-xs text-muted-foreground">Tic Tac Toe Premium</p>
          <p className="text-xs text-muted-foreground">Version 1.0.0</p>
        </div>
      </div>
    </div>
  );
};

export default SettingsScreen;
