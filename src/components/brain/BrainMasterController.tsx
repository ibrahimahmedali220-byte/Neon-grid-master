import React, { useState } from 'react';
import BrainMasterHome from './BrainMasterHome';
import PuzzleGameScreen from './PuzzleGameScreen';
import PuzzleLevelsScreen from './PuzzleLevelsScreen';
import PuzzleLeaderboardScreen from './PuzzleLeaderboardScreen';
import DailyChallengeScreen from './DailyChallengeScreen';
import AdminPanelScreen from './AdminPanelScreen';
import { getCurrentPuzzleLevel } from '@/lib/puzzleStore';
import { soundSystem } from '@/lib/soundSystem';
import confetti from 'canvas-confetti';

type BrainScreen = 'home' | 'game' | 'levels' | 'leaderboard' | 'daily' | 'settings' | 'admin';

interface BrainMasterControllerProps {
  coins: number;
  onBack: () => void;
  onCoinsUpdate: (newCoins: number) => void;
  onSettings: () => void;
}

const BrainMasterController: React.FC<BrainMasterControllerProps> = ({
  coins,
  onBack,
  onCoinsUpdate,
  onSettings,
}) => {
  const [currentScreen, setCurrentScreen] = useState<BrainScreen>('home');
  const [currentLevel, setCurrentLevel] = useState(1);

  const handleStartGame = async () => {
    soundSystem.playClick();
    const level = await getCurrentPuzzleLevel();
    setCurrentLevel(level);
    setCurrentScreen('game');
  };

  const handleSelectLevel = (level: number) => {
    setCurrentLevel(level);
    setCurrentScreen('game');
  };

  const handleGameComplete = async (coinsEarned: number, streakMilestone: boolean) => {
    if (streakMilestone) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#a855f7', '#ec4899', '#22d3ee'],
      });
    }

    // Move to the next level explicitly
    setCurrentLevel(prev => prev + 1);
    // Force re-render by briefly switching screen
    setCurrentScreen('home');
    setTimeout(() => {
      setCurrentScreen('game');
    }, 50);
  };

  const handleGameBack = () => {
    setCurrentScreen('home');
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'home':
        return (
          <BrainMasterHome
            coins={coins}
            onBack={onBack}
            onStartGame={handleStartGame}
            onLevels={() => setCurrentScreen('levels')}
            onDailyChallenge={() => setCurrentScreen('daily')}
            onLeaderboard={() => setCurrentScreen('leaderboard')}
            onSettings={onSettings}
            onAdmin={() => setCurrentScreen('admin')}
          />
        );

      case 'game':
        return (
          <PuzzleGameScreen
            level={currentLevel}
            coins={coins}
            onBack={handleGameBack}
            onComplete={handleGameComplete}
            onCoinsUpdate={onCoinsUpdate}
          />
        );

      case 'levels':
        return (
          <PuzzleLevelsScreen
            onBack={() => setCurrentScreen('home')}
            onSelectLevel={handleSelectLevel}
          />
        );

      case 'leaderboard':
        return (
          <PuzzleLeaderboardScreen
            onBack={() => setCurrentScreen('home')}
          />
        );

      case 'daily':
        return (
          <DailyChallengeScreen
            coins={coins}
            onBack={() => setCurrentScreen('home')}
            onCoinsUpdate={onCoinsUpdate}
          />
        );

      case 'admin':
        return (
          <AdminPanelScreen
            onBack={() => setCurrentScreen('home')}
          />
        );

      default:
        return null;
    }
  };

  return <>{renderScreen()}</>;
};

export default BrainMasterController;
