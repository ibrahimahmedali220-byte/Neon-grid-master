// Achievement System
import { supabase } from '@/integrations/supabase/client';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  reward: number;
  condition: (stats: AchievementStats) => boolean;
}

export interface AchievementStats {
  totalGames: number;
  totalWins: number;
  currentWinStreak: number;
  bestWinStreak: number;
  onlineWins: number;
  computerWins: number;
  easyWins: number;
  mediumWins: number;
  hardWins: number;
  perfectGames: number; // Games where opponent got 0 moves
  quickWins: number; // Won in 5 or less moves
}

export const ACHIEVEMENTS: Achievement[] = [
  // Common Achievements
  {
    id: 'first_win',
    name: 'First Victory',
    description: 'Win your first game',
    icon: '🏆',
    rarity: 'common',
    reward: 10,
    condition: (stats) => stats.totalWins >= 1
  },
  {
    id: 'getting_started',
    name: 'Getting Started',
    description: 'Play 5 games',
    icon: '🎮',
    rarity: 'common',
    reward: 5,
    condition: (stats) => stats.totalGames >= 5
  },
  {
    id: 'win_streak_3',
    name: 'On Fire',
    description: 'Win 3 games in a row',
    icon: '🔥',
    rarity: 'common',
    reward: 15,
    condition: (stats) => stats.bestWinStreak >= 3
  },
  {
    id: 'ten_wins',
    name: 'Double Digits',
    description: 'Win 10 games total',
    icon: '⭐',
    rarity: 'common',
    reward: 20,
    condition: (stats) => stats.totalWins >= 10
  },
  
  // Rare Achievements
  {
    id: 'win_streak_5',
    name: 'Unstoppable',
    description: 'Win 5 games in a row',
    icon: '💪',
    rarity: 'rare',
    reward: 30,
    condition: (stats) => stats.bestWinStreak >= 5
  },
  {
    id: 'online_warrior',
    name: 'Online Warrior',
    description: 'Win 5 online matches',
    icon: '🌐',
    rarity: 'rare',
    reward: 25,
    condition: (stats) => stats.onlineWins >= 5
  },
  {
    id: 'ai_slayer',
    name: 'AI Slayer',
    description: 'Beat the computer 10 times',
    icon: '🤖',
    rarity: 'rare',
    reward: 25,
    condition: (stats) => stats.computerWins >= 10
  },
  {
    id: 'dedicated_player',
    name: 'Dedicated Player',
    description: 'Play 25 games',
    icon: '🎯',
    rarity: 'rare',
    reward: 35,
    condition: (stats) => stats.totalGames >= 25
  },
  {
    id: 'fifty_wins',
    name: 'Half Century',
    description: 'Win 50 games total',
    icon: '🌟',
    rarity: 'rare',
    reward: 50,
    condition: (stats) => stats.totalWins >= 50
  },
  
  // Epic Achievements
  {
    id: 'win_streak_10',
    name: 'Legend',
    description: 'Win 10 games in a row',
    icon: '👑',
    rarity: 'epic',
    reward: 75,
    condition: (stats) => stats.bestWinStreak >= 10
  },
  {
    id: 'hard_mode_master',
    name: 'Hard Mode Master',
    description: 'Beat hard AI 5 times',
    icon: '🧠',
    rarity: 'epic',
    reward: 60,
    condition: (stats) => stats.hardWins >= 5
  },
  {
    id: 'online_champion',
    name: 'Online Champion',
    description: 'Win 20 online matches',
    icon: '🏅',
    rarity: 'epic',
    reward: 80,
    condition: (stats) => stats.onlineWins >= 20
  },
  {
    id: 'hundred_games',
    name: 'Centurion',
    description: 'Play 100 games',
    icon: '💯',
    rarity: 'epic',
    reward: 100,
    condition: (stats) => stats.totalGames >= 100
  },
  
  // Legendary Achievements
  {
    id: 'perfect_streak',
    name: 'Perfect Streak',
    description: 'Win 15 games in a row',
    icon: '💎',
    rarity: 'legendary',
    reward: 150,
    condition: (stats) => stats.bestWinStreak >= 15
  },
  {
    id: 'tic_tac_god',
    name: 'Tic Tac God',
    description: 'Win 100 games total',
    icon: '🔱',
    rarity: 'legendary',
    reward: 200,
    condition: (stats) => stats.totalWins >= 100
  },
  {
    id: 'master_of_all',
    name: 'Master of All',
    description: 'Beat all AI difficulties 10 times each',
    icon: '🎖️',
    rarity: 'legendary',
    reward: 250,
    condition: (stats) => stats.easyWins >= 10 && stats.mediumWins >= 10 && stats.hardWins >= 10
  },
  {
    id: 'ultimate_champion',
    name: 'Ultimate Champion',
    description: 'Win 50 online matches',
    icon: '🏆',
    rarity: 'legendary',
    reward: 300,
    condition: (stats) => stats.onlineWins >= 50
  }
];

// Get achievement by ID
export const getAchievement = (id: string): Achievement | undefined => {
  return ACHIEVEMENTS.find(a => a.id === id);
};

// Get rarity color
export const getRarityColor = (rarity: Achievement['rarity']): string => {
  switch (rarity) {
    case 'common': return 'text-gray-400';
    case 'rare': return 'text-blue-400';
    case 'epic': return 'text-purple-400';
    case 'legendary': return 'text-yellow-400';
  }
};

export const getRarityBg = (rarity: Achievement['rarity']): string => {
  switch (rarity) {
    case 'common': return 'bg-gray-500/20 border-gray-500/50';
    case 'rare': return 'bg-blue-500/20 border-blue-500/50';
    case 'epic': return 'bg-purple-500/20 border-purple-500/50';
    case 'legendary': return 'bg-yellow-500/20 border-yellow-500/50';
  }
};

// Check and unlock achievements
export const checkAchievements = async (
  stats: AchievementStats,
  unlockedIds: string[]
): Promise<Achievement[]> => {
  const newlyUnlocked: Achievement[] = [];
  
  for (const achievement of ACHIEVEMENTS) {
    if (!unlockedIds.includes(achievement.id) && achievement.condition(stats)) {
      newlyUnlocked.push(achievement);
    }
  }
  
  return newlyUnlocked;
};

// Save unlocked achievement to database
export const saveAchievement = async (achievementId: string): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  
  const { error } = await supabase
    .from('achievements')
    .insert({
      user_id: user.id,
      achievement_id: achievementId
    });
  
  return !error;
};

// Get user's unlocked achievements
export const getUserAchievements = async (): Promise<string[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  
  const { data, error } = await supabase
    .from('achievements')
    .select('achievement_id')
    .eq('user_id', user.id);
  
  if (error || !data) return [];
  
  return data.map(a => a.achievement_id);
};
