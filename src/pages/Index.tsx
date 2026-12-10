import React, { useState, useCallback, useEffect, lazy, Suspense } from 'react';
import { supabase } from '@/integrations/supabase/client';
import LoadingScreen from '@/components/screens/LoadingScreen';
import HomeScreen from '@/components/screens/HomeScreen';
import GameAssistant from '@/components/game/GameAssistant';
import AchievementPopup from '@/components/game/AchievementPopup';
import LevelUpPopup from '@/components/game/LevelUpPopup';


// Lazy load heavy screens
const ModeSelectScreen = lazy(() => import('@/components/screens/ModeSelectScreen'));
const DifficultyScreen = lazy(() => import('@/components/screens/DifficultyScreen'));
const GameScreen = lazy(() => import('@/components/screens/GameScreen'));
const ProfileScreen = lazy(() => import('@/components/screens/ProfileScreen'));
const StoreScreen = lazy(() => import('@/components/screens/StoreScreen'));
const LeaderboardScreen = lazy(() => import('@/components/screens/LeaderboardScreen'));
const OnlineLobbyScreen = lazy(() => import('@/components/screens/OnlineLobbyScreen'));
const OnlineGameScreen = lazy(() => import('@/components/screens/OnlineGameScreen'));
const SettingsScreen = lazy(() => import('@/components/screens/SettingsScreen'));
const ChallengeGameScreen = lazy(() => import('@/components/screens/ChallengeGameScreen'));
const BoardSizeScreen = lazy(() => import('@/components/screens/BoardSizeScreen'));
const ChallengeBoard = lazy(() => import('@/components/game/ChallengeBoard'));
const SocialMessagingHub = lazy(() => import('@/components/social/SocialMessagingHub'));
const BrainMasterController = lazy(() => import('@/components/brain/BrainMasterController'));

import { type GameMode } from '@/components/screens/ModeSelectScreen';
import { type BoardSize } from '@/components/screens/BoardSizeScreen';
import {
  getGameState,
  addGameResult,
  purchaseItem,
  selectItem,
  updateUserName,
  claimDailyBonus,
  simulateReferral,
  updateSessionWins,
  resetSessionWins,
  getLeaderboard,
  type GameState,
} from '@/lib/gameStore';
import { recordGameResult, getUserProgress, type ChallengeMatch } from '@/lib/progressStore';
import { soundSystem } from '@/lib/soundSystem';
import { checkAchievements, getUserAchievements, saveAchievement, type Achievement, type AchievementStats } from '@/lib/achievements';
import type { Difficulty } from '@/lib/gameAI';
import type { GameMatch } from '@/lib/multiplayerStore';

type Screen = 'loading' | 'home' | 'mode-select' | 'board-size' | 'difficulty' | 'game' | 'profile' | 'store' | 'leaderboard' | 'online-lobby' | 'online-game' | 'settings' | 'challenge-board' | 'challenge-game' | 'brain-master';

const Index: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<Screen>('loading');
  const [gameState, setGameState] = useState<GameState>(getGameState);
  const [selectedMode, setSelectedMode] = useState<GameMode>('computer');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');
  const [selectedBoardSize, setSelectedBoardSize] = useState<BoardSize>(3);
  const [isMuted, setIsMuted] = useState(soundSystem.getMuted());
  const [onlineMatch, setOnlineMatch] = useState<GameMatch | null>(null);
  const [isOnlineHost, setIsOnlineHost] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [newAchievement, setNewAchievement] = useState<Achievement | null>(null);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [levelUpData, setLevelUpData] = useState({ level: 1, coins: 0, xp: 0 });
  const [challengeMatch, setChallengeMatch] = useState<ChallengeMatch | null>(null);
  const [isChallengeHost, setIsChallengeHost] = useState(false);
  const [brainCoins, setBrainCoins] = useState(0);

  // Load brain coins on mount

  useEffect(() => {
    const loadBrainCoins = async () => {
      if (isAuthenticated) {
        const progress = await getUserProgress();
        if (progress) {
          setBrainCoins(progress.coins);
        }
      }
    };
    loadBrainCoins();
  }, [isAuthenticated]);
  
  // Silent sign-in: online multiplayer needs a session, but users never see a login screen
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        setIsAuthenticated(true);
        return;
      }
      const { error } = await supabase.auth.signInAnonymously();
      setIsAuthenticated(!error);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session?.user);
    });

    return () => subscription.unsubscribe();
  }, []);
  
  // Refresh game state from storage
  const refreshGameState = useCallback(() => {
    setGameState(getGameState());
  }, []);
  
  useEffect(() => {
    refreshGameState();
  }, [refreshGameState]);

  // Sync sound pack with game state
  useEffect(() => {
    if (gameState.selectedSoundPack) {
      soundSystem.setSoundPack(gameState.selectedSoundPack as any);
    }
  }, [gameState.selectedSoundPack]);

  const handleLoadingComplete = () => {
    setCurrentScreen('home');
  };
  
  
  const handlePlay = () => {
    setCurrentScreen('mode-select');
  };
  
  const handleSelectMode = (mode: GameMode) => {
    setSelectedMode(mode);
    if (mode === 'computer') {
      setCurrentScreen('board-size');
    } else if (mode === 'online') {
      setCurrentScreen('online-lobby');
    } else {
      // VS Friend - also show board size
      setCurrentScreen('board-size');
    }
  };

  const handleSelectBoardSize = (size: BoardSize) => {
    setSelectedBoardSize(size);
    if (selectedMode === 'computer') {
      setCurrentScreen('difficulty');
    } else {
      // VS Friend, skip difficulty
      setSelectedDifficulty('medium');
      setCurrentScreen('game');
    }
  };

  const handleOnlineRoomCreated = (match: GameMatch, isHost: boolean) => {
    setOnlineMatch(match);
    setIsOnlineHost(isHost);
    setCurrentScreen('online-game');
  };

  const handleChallengeMatchReady = (match: ChallengeMatch, isHost: boolean) => {
    setChallengeMatch(match);
    setIsChallengeHost(isHost);
    setCurrentScreen('challenge-game');
  };
  
  const handleSelectDifficulty = (difficulty: Difficulty) => {
    setSelectedDifficulty(difficulty);
    setCurrentScreen('game');
  };
  
  const handleGameEnd = useCallback(async (result: 'win' | 'loss' | 'draw') => {
    const opponent = selectedMode;
    addGameResult(result, opponent, selectedMode === 'computer' ? selectedDifficulty : undefined);
    updateSessionWins(result);
    refreshGameState();

    // Record game result for level system (only if authenticated)
    if (isAuthenticated) {
      const progressResult = await recordGameResult(result === 'win');
      
      // Show level up popup if leveled up
      if (progressResult.leveledUp) {
        setLevelUpData({
          level: progressResult.newLevel,
          coins: progressResult.coinsEarned,
          xp: progressResult.xpGained
        });
        setShowLevelUp(true);
      }

      // Check achievements
      const state = getGameState();
      const unlockedIds = await getUserAchievements();
      const stats: AchievementStats = {
        totalGames: state.totalGames,
        totalWins: state.totalWins,
        currentWinStreak: state.currentWinStreak,
        bestWinStreak: state.bestWinStreak,
        onlineWins: state.gameHistory.filter(h => h.opponent === 'online' && h.result === 'win').length,
        computerWins: state.gameHistory.filter(h => h.opponent === 'computer' && h.result === 'win').length,
        easyWins: state.gameHistory.filter(h => h.difficulty === 'easy' && h.result === 'win').length,
        mediumWins: state.gameHistory.filter(h => h.difficulty === 'medium' && h.result === 'win').length,
        hardWins: state.gameHistory.filter(h => h.difficulty === 'hard' && h.result === 'win').length,
        perfectGames: 0,
        quickWins: 0,
      };
      
      const newAchievements = await checkAchievements(stats, unlockedIds);
      if (newAchievements.length > 0) {
        for (const achievement of newAchievements) {
          await saveAchievement(achievement.id);
          soundSystem.playAchievement();
          setNewAchievement(achievement);
        }
      }
    }
  }, [selectedMode, selectedDifficulty, refreshGameState, isAuthenticated]);

  const handleMuteToggle = () => {
    const newMuted = soundSystem.toggleMute();
    setIsMuted(newMuted);
  };

  const handleResetSessionWins = () => {
    resetSessionWins();
    refreshGameState();
  };
  
  const handlePurchase = (itemId: string): boolean => {
    const result = purchaseItem(itemId);
    if (result) {
      setGameState(result);
      return true;
    }
    return false;
  };
  
  const handleSelect = (itemId: string) => {
    const result = selectItem(itemId);
    if (result) {
      setGameState(result);
      // Update sound pack if a sound pack was selected
      const item = result.storeItems.find(i => i.id === itemId);
      if (item?.type === 'sound-pack' && item.soundPack) {
        soundSystem.setSoundPack(item.soundPack as any);
      }
    }
  };
  
  const handleUpdateName = (name: string) => {
    const result = updateUserName(name);
    setGameState(result);
  };
  
  const handleClaimDaily = (): boolean => {
    const result = claimDailyBonus();
    if (result) {
      setGameState(result);
      return true;
    }
    return false;
  };
  
  const handleSimulateReferral = () => {
    const result = simulateReferral();
    setGameState(result);
  };
  
  const goHome = () => {
    refreshGameState();
    setCurrentScreen('home');
  };
  
  const goBack = () => {
    switch (currentScreen) {
      case 'mode-select':
        setCurrentScreen('home');
        break;
      case 'board-size':
        setCurrentScreen('mode-select');
        break;
      case 'difficulty':
        setCurrentScreen('board-size');
        break;
      case 'game':
        setCurrentScreen(selectedMode === 'computer' ? 'difficulty' : 'board-size');
        break;
      case 'online-lobby':
        setCurrentScreen('mode-select');
        break;
      case 'online-game':
        setOnlineMatch(null);
        setCurrentScreen('mode-select');
        break;
      case 'challenge-board':
        setCurrentScreen('online-lobby');
        break;
      case 'challenge-game':
        setChallengeMatch(null);
        setCurrentScreen('challenge-board');
        break;
      case 'settings':
        setCurrentScreen('home');
        break;
      case 'profile':
      case 'store':
      case 'leaderboard':
        setCurrentScreen('home');
        break;
      default:
        setCurrentScreen('home');
    }
    refreshGameState();
  };
  
  const renderScreen = () => {
    switch (currentScreen) {
      case 'loading':
        return <LoadingScreen onComplete={handleLoadingComplete} />;
      case 'home':
        return (
          <HomeScreen
            coins={gameState.coins}
            onPlay={handlePlay}
            onStore={() => setCurrentScreen('store')}
            onProfile={() => setCurrentScreen('profile')}
            onLeaderboard={() => setCurrentScreen('leaderboard')}
            onBrainMaster={() => setCurrentScreen('brain-master')}
            isMuted={isMuted}
            onMuteToggle={handleMuteToggle}
          />
        );
      case 'brain-master':
        return (
          <BrainMasterController
            coins={brainCoins}
            onBack={goHome}
            onCoinsUpdate={setBrainCoins}
            onSettings={() => setCurrentScreen('settings')}
          />
        );
      case 'mode-select':
        return (
          <ModeSelectScreen
            onSelectMode={handleSelectMode}
            onBack={goBack}
          />
        );
      case 'board-size':
        return (
          <BoardSizeScreen
            onSelectSize={handleSelectBoardSize}
            onBack={goBack}
          />
        );
      case 'difficulty':
        return (
          <DifficultyScreen
            onSelectDifficulty={handleSelectDifficulty}
            onBack={goBack}
          />
        );
      case 'game':
        return (
          <GameScreen
            mode={selectedMode}
            difficulty={selectedDifficulty}
            boardSize={selectedBoardSize}
            xColor={gameState.selectedXColor}
            oColor={gameState.selectedOColor}
            theme={gameState.selectedTheme}
            sessionWins={gameState.sessionWins}
            onGameEnd={handleGameEnd}
            onBack={goBack}
            onHome={goHome}
            onResetSession={handleResetSessionWins}
          />
        );
      case 'profile':
        return (
          <ProfileScreen
            gameState={gameState}
            onBack={goBack}
            onUpdateName={handleUpdateName}
            onClaimDaily={handleClaimDaily}
            onSimulateReferral={handleSimulateReferral}
            onSettings={() => setCurrentScreen('settings')}
          />
        );
      case 'store':
        return (
          <StoreScreen
            gameState={gameState}
            onBack={goBack}
            onPurchase={handlePurchase}
            onSelect={handleSelect}
          />
        );
      case 'leaderboard':
        return (
          <LeaderboardScreen
            leaderboard={getLeaderboard()}
            coins={gameState.coins}
            onBack={goBack}
          />
        );
      case 'online-lobby':
        return (
          <OnlineLobbyScreen
            onBack={goBack}
            onRoomCreated={handleOnlineRoomCreated}
            onChallengeBoard={() => setCurrentScreen('challenge-board')}
          />
        );
      case 'challenge-board':
        return (
          <ChallengeBoard
            onBack={goBack}
            onMatchReady={handleChallengeMatchReady}
          />
        );
      case 'challenge-game':
        return challengeMatch ? (
          <ChallengeGameScreen
            match={challengeMatch}
            isHost={isChallengeHost}
            onBack={goBack}
            onHome={goHome}
          />
        ) : null;
      case 'online-game':
        return onlineMatch ? (
          <OnlineGameScreen
            initialMatch={onlineMatch}
            isHost={isOnlineHost}
            onBack={goBack}
            sessionWins={gameState.sessionWins}
          />
        ) : null;
      case 'settings':
        return (
          <SettingsScreen
            gameState={gameState}
            onBack={goBack}
          />
        );
      default:
        return null;
    }
  };
  
  return (
    <div className="min-h-screen">
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-background"><div className="text-primary font-orbitron animate-pulse text-xl">Loading...</div></div>}>
        {renderScreen()}
      </Suspense>

      {newAchievement && (
        <AchievementPopup
          achievement={newAchievement}
          onClose={() => setNewAchievement(null)}
        />
      )}
      <LevelUpPopup
        level={levelUpData.level}
        coinsEarned={levelUpData.coins}
        xpGained={levelUpData.xp}
        isOpen={showLevelUp}
        onClose={() => setShowLevelUp(false)}
      />
      <GameAssistant />
      <Suspense fallback={null}>
        <SocialMessagingHub />
      </Suspense>
    </div>
  );
};

export default Index;
