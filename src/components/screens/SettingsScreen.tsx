import React, { useState } from 'react';
import { ArrowLeft, Volume2, VolumeX, Music } from 'lucide-react';
import CoinDisplay from '../game/CoinDisplay';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { soundSystem } from '@/lib/soundSystem';
import { backgroundMusic, MUSIC_TRACKS } from '@/lib/backgroundMusic';
import type { GameState } from '@/lib/gameStore';

interface SettingsScreenProps {
  gameState: GameState;
  onBack: () => void;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({
  gameState,
  onBack,
}) => {
  const [sfxEnabled, setSfxEnabled] = useState(!soundSystem.getMuted());
  const [musicEnabled, setMusicEnabled] = useState(!backgroundMusic.getMuted());
  const [musicVolume, setMusicVolume] = useState(Math.round(backgroundMusic.getVolume() * 100));
  const [currentTrack, setCurrentTrack] = useState(backgroundMusic.getCurrentTrack().id);

  const handleToggleSfx = (checked: boolean) => {
    soundSystem.setMuted(!checked);
    setSfxEnabled(checked);
    if (checked) soundSystem.playClick();
  };

  const handleToggleMusic = (checked: boolean) => {
    backgroundMusic.setMuted(!checked);
    setMusicEnabled(checked);
  };

  const handleVolumeChange = (values: number[]) => {
    const vol = values[0] ?? 50;
    setMusicVolume(vol);
    backgroundMusic.setVolume(vol / 100);
  };

  const handleSelectTrack = async (trackId: string) => {
    setCurrentTrack(trackId);
    await backgroundMusic.setTrack(trackId);
  };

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

        {/* Audio & Music Preferences */}
        <div className="glass-card p-6 rounded-2xl scale-in space-y-5">
          <h3 className="font-orbitron text-lg font-bold neon-text-cyan">Sound &amp; Music</h3>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {sfxEnabled ? (
                <Volume2 className="w-5 h-5 text-primary" />
              ) : (
                <VolumeX className="w-5 h-5 text-muted-foreground" />
              )}
              <div>
                <p className="font-medium text-foreground">Sound Effects</p>
                <p className="text-xs text-muted-foreground">Move, win &amp; button sounds</p>
              </div>
            </div>
            <Switch checked={sfxEnabled} onCheckedChange={handleToggleSfx} />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Music className={`w-5 h-5 ${musicEnabled ? 'text-secondary' : 'text-muted-foreground'}`} />
              <div>
                <p className="font-medium text-foreground">Background Music</p>
                <p className="text-xs text-muted-foreground">Ambient looping soundtrack</p>
              </div>
            </div>
            <Switch checked={musicEnabled} onCheckedChange={handleToggleMusic} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Music Volume</span>
              <span className="font-orbitron text-foreground">{musicVolume}%</span>
            </div>
            <Slider
              value={[musicVolume]}
              min={0}
              max={100}
              step={5}
              onValueChange={handleVolumeChange}
              disabled={!musicEnabled}
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Music Track</p>
            <div className="grid grid-cols-2 gap-2">
              {MUSIC_TRACKS.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => handleSelectTrack(track.id)}
                  className={`p-2.5 rounded-xl text-left text-xs font-medium border transition-colors ${
                    currentTrack === track.id
                      ? 'bg-primary/20 border-primary text-primary'
                      : 'bg-muted/30 border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {track.name}
                </button>
              ))}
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
