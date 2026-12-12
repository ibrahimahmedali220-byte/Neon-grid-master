import React, { useState, useCallback, useEffect, Suspense } from 'react';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import LoadingScreen from '@/components/screens/LoadingScreen';
import HomeScreen from '@/components/screens/HomeScreen';

const AchievementPopup = lazyWithRetry(() => import('@/components/game/AchievementPopup'));
const LevelUpPopup = lazyWithRetry(() => import('@/components/game/LevelUpPopup'));


// Lazy load heavy screens with automatic retry & stale-chunk recovery
const ModeSelectScreen = lazyWithRetry(() => import('@/components/screens/ModeSelectScreen'));
const DifficultyScreen = lazyWithRetry(() => import('@/components/screens/DifficultyScreen'));
const GameScreen = lazyWithRetry(() => import('@/components/screens/GameScreen'));
const ProfileScreen = lazyWithRetry(() => import('@/components/screens/ProfileScreen'));
const StoreScreen = lazyWithRetry(() => import('@/components/screens/StoreScreen'));
const LeaderboardScreen = lazyWithRetry(() => import('@/components/screens/LeaderboardScreen'));
const OnlineLobbyScreen = lazyWithRetry(() => import('@/components/screens/OnlineLobbyScreen'));
const OnlineGameScreen = lazyWithRetry(() => import('@/components/screens/OnlineGameScreen'));
const SettingsScreen = lazyWithRetry(() => import('@/components/screens/SettingsScreen'));
const ChallengeGameScreen = lazyWithRetry(() => import('@/components/screens/ChallengeGameScreen'));
const BoardSizeScreen = lazyWithRetry(() => import('@/components/screens/BoardSizeScreen'));
const ChallengeBoard = lazyWithRetry(() => import('@/components/game/ChallengeBoard'));
const BrainMasterController = lazyWithRetry(() => import('@/components/brain/BrainMasterController'));

import { type GameMode } from '@/components/screens/ModeSelectScreen';
import { type BoardSize } from '@/components/screens/BoardSizeScreen';
import {
  getGameState,
  addGameResult,
  purchaseItem,
  selectItem,
  updateUserName,
  claimDailyBonus,
  updateSessionWins,
  resetSessionWins,
  getLeaderboard,
  syncCoinsFromCloud,
  type GameState,
  type LeaderboardEntry,
} from '@/lib/gameStore';
import { recordGameResult, getUserProgress, fetchRealLeaderboard, type ChallengeMatch } from '@/lib/progressStore';
import { updateProfile } from '@/lib/socialStore';
import { soundSystem } from '@/lib/soundSystem';
import { checkAchievements, getUserAchievements, saveAchievement, type Achievement, type AchievementStats } from '@/lib/achievements';
import type { Difficulty } from '@/lib/gameAI';
import type { GameMatch } from '@/lib/multiplayerStore';
import { syncDocumentSeo } from '@/lib/seo';

const SCREEN_TITLES: Record<Screen, string> = {
  loading: 'Tic Tac Toe Vexlyra – Free Tic Tac Toe Online & Brain Games',
  home: 'Tic Tac Toe Vexlyra – Free Tic Tac Toe Online & Brain Games',
  'mode-select': 'Select Game Mode – Tic Tac Toe Vexlyra',
  'board-size': 'Choose Board Size – Tic Tac Toe Vexlyra',
  difficulty: 'Choose AI Difficulty – Tic Tac Toe Vexlyra',
  game: 'Play Tic Tac Toe – Tic Tac Toe Vexlyra',
  profile: 'Player Profile & Daily Missions – Tic Tac Toe Vexlyra',
  store: 'Neon Store & Themes – Tic Tac Toe Vexlyra',
  leaderboard: 'Ranked Leaderboard – Tic Tac Toe Vexlyra',
  'online-lobby': 'Online Multiplayer Lobby – Tic Tac Toe Vexlyra',
  'online-game': 'Online Match – Tic Tac Toe Vexlyra',
  settings: 'Settings – Tic Tac Toe Vexlyra',
  'challenge-board': 'Coin Challenge Board – Tic Tac Toe Vexlyra',
  'challenge-game': 'Coin Challenge Match – Tic Tac Toe Vexlyra',
  'brain-master': 'Brain Master 500+ Puzzles – Tic Tac Toe Vexlyra',
};

type Screen = 'loading' | 'home' | 'mode-select' | 'board-size' | 'difficulty' | 'game' | 'profile' | 'store' | 'leaderboard' | 'online-lobby' | 'online-game' | 'settings' | 'challenge-board' | 'challenge-game' | 'brain-master';

const Index: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<Screen>('loading');
  const [settingsReturnScreen, setSettingsReturnScreen] = useState<Screen>('home');
  const [gameState, setGameState] = useState<GameState>(getGameState);
  const [selectedMode, setSelectedMode] = useState<GameMode>('computer');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');
  const [selectedBoardSize, setSelectedBoardSize] = useState<BoardSize>(3);
  const [isMuted, setIsMuted] = useState(soundSystem.getMuted());
  const [onlineMatch, setOnlineMatch] = useState<GameMatch | null>(null);
  const [isOnlineHost, setIsOnlineHost] = useState(false);
  const [onlineCoinBet, setOnlineCoinBet] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [newAchievement, setNewAchievement] = useState<Achievement | null>(null);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [levelUpData, setLevelUpData] = useState({ level: 1, coins: 0, xp: 0 });
  const [challengeMatch, setChallengeMatch] = useState<ChallengeMatch | null>(null);
  const [isChallengeHost, setIsChallengeHost] = useState(false);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>(getLeaderboard);

  // Refresh game state from storage
  const refreshGameState = useCallback(() => {
    setGameState(getGameState());
    setIsMuted(soundSystem.getMuted());
  }, []);

  // Unify cloud coins with local wallet on auth
  useEffect(() => {
    const syncCloudCoins = async () => {
      if (isAuthenticated) {
        const progress = await getUserProgress();
        if (progress) {
          syncCoinsFromCloud(progress.coins);
          refreshGameState();
        }
      }
    };
    syncCloudCoins();
  }, [isAuthenticated, refreshGameState]);

  // Load real leaderboard when visiting LeaderboardScreen
  useEffect(() => {
    if (currentScreen !== 'leaderboard') return;
    let active = true;
    const loadLeaderboard = async () => {
      const realEntries = await fetchRealLeaderboard();
      if (!active) return;
      setLeaderboardEntries(realEntries.length > 0 ? realEntries : getLeaderboard());
    };
    loadLeaderboard();
    return () => { active = false; };
  }, [currentScreen]);

  // Silent sign-in: online multiplayer needs a session, but users never see a login screen
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsAuthenticated(false);
      return;
    }

    supabase.auth.getSession()
      .then(async ({ data: { session } }) => {
        if (session?.user) {
          setIsAuthenticated(true);
          return;
        }
        const { error } = await supabase.auth.signInAnonymously();
        setIsAuthenticated(!error);
      })
      .catch(() => {
        setIsAuthenticated(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session?.user);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    refreshGameState();
  }, [refreshGameState]);

  // Sync sound pack with game state
  useEffect(() => {
    if (gameState.selectedSoundPack) {
      soundSystem.setSoundPack(gameState.selectedSoundPack);
    }
  }, [gameState.selectedSoundPack]);

  // Sync canonical URL, OpenGraph URL, robots, page title, and active screen state for offline/reconnection handler
  useEffect(() => {
    syncDocumentSeo({
      title: SCREEN_TITLES[currentScreen],
      noindex: false,
    });
    document.body.dataset.screen = currentScreen;
    window.dispatchEvent(new CustomEvent('vexlyra:screenchange', { detail: currentScreen }));
  }, [currentScreen]);

  const handleLoadingComplete = useCallback(() => {
    setCurrentScreen('home');
  }, []);

  const handlePlay = () => {
    setCurrentScreen('mode-select');
  };

  const handleSelectMode = (mode: GameMode) => {
    setSelectedMode(mode);
    if (mode === 'infinity') {
      setSelectedBoardSize(3);
      setCurrentScreen('difficulty');
    } else if (mode === 'computer') {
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

  const handleOnlineRoomCreated = (match: GameMatch, isHost: boolean, coinBet: number = 0) => {
    setOnlineMatch(match);
    setIsOnlineHost(isHost);
    setOnlineCoinBet(coinBet);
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
    addGameResult(
      result,
      opponent,
      selectedMode === 'computer' || selectedMode === 'infinity' ? selectedDifficulty : undefined
    );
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
        soundSystem.setSoundPack(item.soundPack);
      }
    }
  };

  const handleUpdateName = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const result = updateUserName(trimmed);
    setGameState(result);
    if (isAuthenticated) {
      updateProfile({ username: trimmed });
    }
  };

  const handleClaimDaily = (): boolean => {
    const result = claimDailyBonus();
    if (result) {
      setGameState(result);
      return true;
    }
    return false;
  };

  const handleBrainCoinsUpdate = (newCoins: number) => {
    syncCoinsFromCloud(newCoins);
    refreshGameState();
  };

  const openSettings = (from: Screen) => {
    setSettingsReturnScreen(from);
    setCurrentScreen('settings');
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
        setCurrentScreen(selectedMode === 'infinity' ? 'mode-select' : 'board-size');
        break;
      case 'game':
        setCurrentScreen(selectedMode === 'computer' || selectedMode === 'infinity' ? 'difficulty' : 'board-size');
        break;
      case 'online-lobby':
        setCurrentScreen('mode-select');
        break;
      case 'online-game':
        setOnlineMatch(null);
        setOnlineCoinBet(0);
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
        setCurrentScreen(settingsReturnScreen);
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
            coins={gameState.coins}
            onBack={goHome}
            onCoinsUpdate={handleBrainCoinsUpdate}
            onSettings={() => openSettings('brain-master')}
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
            onSettings={() => openSettings('profile')}
            onRefreshState={refreshGameState}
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
            leaderboard={leaderboardEntries}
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
            coinBet={onlineCoinBet}
            onGameEnd={handleGameEnd}
            onCoinsChange={refreshGameState}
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
    <div className="min-h-screen bg-[#090a0f]">
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#090a0f] text-white"><div className="text-primary font-orbitron animate-pulse text-xl">Loading...</div></div>}>
        {renderScreen()}
      </Suspense>

      {newAchievement && (
        <Suspense fallback={null}>
          <AchievementPopup
            achievement={newAchievement}
            onClose={() => setNewAchievement(null)}
          />
        </Suspense>
      )}
      {showLevelUp && (
        <Suspense fallback={null}>
          <LevelUpPopup
            level={levelUpData.level}
            coinsEarned={levelUpData.coins}
            xpGained={levelUpData.xp}
            isOpen={showLevelUp}
            onClose={() => setShowLevelUp(false)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default Index;
